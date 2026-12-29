const {
  evaluateSentimentRouting,
  calculateNPS,
  calculateConversionRate,
  extractFeedbackTags,
  isValidGooglePlaceId,
  isValidGoogleReviewUrl,
  generateGoogleReviewUrl,
  resolveGoogleReviewUrl,
  hasConfiguredGoogleReviewUrl
} = require('../src/services/sentimentService');

describe('Sentiment & Routing Service (Core Domain Logic)', () => {
  describe('evaluateSentimentRouting()', () => {
    test('routes 5-star rating to GOOGLE_MAPS with positive sentiment', () => {
      const result = evaluateSentimentRouting(5, 4);
      expect(result.routedTo).toBe('GOOGLE_MAPS');
      expect(result.isPositive).toBe(true);
      expect(result.sentimentLabel).toBe('POSITIVE');
      expect(result.sentimentScore).toBe(1.0);
      expect(result.requiresInternalAlert).toBe(false);
    });

    test('routes 4-star rating to GOOGLE_MAPS when threshold is 4', () => {
      const result = evaluateSentimentRouting(4, 4);
      expect(result.routedTo).toBe('GOOGLE_MAPS');
      expect(result.isPositive).toBe(true);
      expect(result.sentimentLabel).toBe('POSITIVE');
      expect(result.sentimentScore).toBe(0.75);
    });

    test('routes 4-star rating to INTERNAL_RESOLUTION when strict threshold is 5', () => {
      const result = evaluateSentimentRouting(4, 5);
      expect(result.routedTo).toBe('INTERNAL_RESOLUTION');
      expect(result.isPositive).toBe(false);
      expect(result.requiresInternalAlert).toBe(true);
    });

    test('routes 3-star rating to INTERNAL_RESOLUTION with neutral sentiment', () => {
      const result = evaluateSentimentRouting(3, 4);
      expect(result.routedTo).toBe('INTERNAL_RESOLUTION');
      expect(result.isPositive).toBe(false);
      expect(result.sentimentLabel).toBe('NEUTRAL');
      expect(result.sentimentScore).toBe(0.0);
    });

    test('routes 1-star rating to INTERNAL_RESOLUTION with high alert flag', () => {
      const result = evaluateSentimentRouting(1, 4);
      expect(result.routedTo).toBe('INTERNAL_RESOLUTION');
      expect(result.isPositive).toBe(false);
      expect(result.sentimentLabel).toBe('NEGATIVE');
      expect(result.sentimentScore).toBe(-1.0);
      expect(result.requiresInternalAlert).toBe(true);
    });

    test('throws an error for invalid ratings out of 1-5 range', () => {
      expect(() => evaluateSentimentRouting(0)).toThrow('Rating must be an integer between 1 and 5');
      expect(() => evaluateSentimentRouting(6)).toThrow('Rating must be an integer between 1 and 5');
      expect(() => evaluateSentimentRouting('invalid')).toThrow('Rating must be an integer between 1 and 5');
    });
  });

  describe('calculateNPS()', () => {
    test('calculates correct NPS with mixed promoters, passives, and detractors', () => {
      // 6 promoters (5, 5, 5, 4, 4, 4) = 60%
      // 2 passives (3, 3) = 20%
      // 2 detractors (1, 2) = 20%
      // NPS = 60 - 20 = 40
      const ratings = [5, 5, 5, 4, 4, 4, 3, 3, 2, 1];
      const nps = calculateNPS(ratings);

      expect(nps.totalResponses).toBe(10);
      expect(nps.promotersCount).toBe(6);
      expect(nps.passivesCount).toBe(2);
      expect(nps.detractorsCount).toBe(2);
      expect(nps.promoterPercentage).toBe(60);
      expect(nps.detractorPercentage).toBe(20);
      expect(nps.npsScore).toBe(40);
    });

    test('returns 100 for all 5-star ratings', () => {
      const nps = calculateNPS([5, 5, 5]);
      expect(nps.npsScore).toBe(100);
      expect(nps.detractorPercentage).toBe(0);
    });

    test('handles empty ratings gracefully', () => {
      const nps = calculateNPS([]);
      expect(nps.npsScore).toBe(0);
      expect(nps.totalResponses).toBe(0);
    });
  });

  describe('calculateConversionRate()', () => {
    test('calculates standard conversion percentage', () => {
      expect(calculateConversionRate(100, 25)).toBe(25);
      expect(calculateConversionRate(50, 15)).toBe(30);
    });

    test('returns 0 when sent count is 0', () => {
      expect(calculateConversionRate(0, 0)).toBe(0);
    });
  });

  describe('extractFeedbackTags()', () => {
    test('extracts speed and pricing tags from customer text', () => {
      const text = 'The bill was too expensive and the wait was over two hours.';
      const tags = extractFeedbackTags(text);
      expect(tags).toContain('pricing');
      expect(tags).toContain('speed');
    });

    test('extracts staff and quality tags', () => {
      const text = 'The technician was very rude and the work was poor quality.';
      const tags = extractFeedbackTags(text);
      expect(tags).toContain('staff');
      expect(tags).toContain('quality');
    });

    test('returns empty array when text has no matched keywords', () => {
      expect(extractFeedbackTags('It was okay today.')).toEqual([]);
      expect(extractFeedbackTags('')).toEqual([]);
    });
  });

  describe('Google place ID & review URL helpers', () => {
    test('recognises valid Place IDs and rejects names/URLs', () => {
      expect(isValidGooglePlaceId('ChIJN1t_tDeuEmsRUsoyG83frY4')).toBe(true);
      expect(isValidGooglePlaceId('Apex Auto Repair')).toBe(false);
      expect(isValidGooglePlaceId('https://maps.google.com/?cid=123')).toBe(false);
      expect(isValidGooglePlaceId('')).toBe(false);
      expect(isValidGooglePlaceId(null)).toBe(false);
    });

    test('accepts official Google review links and rejects other domains', () => {
      expect(isValidGoogleReviewUrl('https://g.page/r/abc123/review')).toBe(true);
      expect(isValidGoogleReviewUrl('https://maps.app.goo.gl/abc123')).toBe(true);
      expect(isValidGoogleReviewUrl('https://search.google.com/local/writereview?placeid=ChIJN1t_tDeuEmsRUsoyG83frY4')).toBe(true);
      expect(isValidGoogleReviewUrl('https://www.google.com/maps/place/Apex+Auto')).toBe(true);
      expect(isValidGoogleReviewUrl('https://example.com/review')).toBe(false);
      expect(isValidGoogleReviewUrl('not-a-url')).toBe(false);
    });

    test('builds valid Google Review link with Place ID', () => {
      const placeId = 'ChIJN1t_tDeuEmsRUsoyG83frY4';
      const url = generateGoogleReviewUrl(placeId);
      expect(url).toBe(`https://search.google.com/local/writereview?placeid=${placeId}`);
    });

    test('falls back to Maps search when placeId is empty', () => {
      const url = generateGoogleReviewUrl(null, { businessName: 'Apex Auto Repair' });
      expect(url).toBe('https://www.google.com/maps/search/?api=1&query=Apex%20Auto%20Repair');
    });

    test('falls back to Maps search for invalid Place IDs', () => {
      const url = generateGoogleReviewUrl('not-a-place-id', { businessName: 'NexaCloud', address: 'Austin, TX' });
      expect(url).toContain('https://www.google.com/maps/search/?api=1&query=');
      expect(url).toContain('NexaCloud');
    });

    test('resolveGoogleReviewUrl prefers saved official link, then Place ID, then search', () => {
      expect(resolveGoogleReviewUrl({
        google_review_url: 'https://g.page/r/abc123/review',
        google_place_id: 'ChIJN1t_tDeuEmsRUsoyG83frY4',
        name: 'Apex'
      })).toBe('https://g.page/r/abc123/review');

      expect(resolveGoogleReviewUrl({
        google_review_url: 'https://example.com/broken',
        google_place_id: 'ChIJN1t_tDeuEmsRUsoyG83frY4',
        name: 'Apex'
      })).toBe('https://search.google.com/local/writereview?placeid=ChIJN1t_tDeuEmsRUsoyG83frY4');

      expect(resolveGoogleReviewUrl({ name: 'Apex Auto Repair' }))
        .toBe('https://www.google.com/maps/search/?api=1&query=Apex%20Auto%20Repair');
    });

    test('hasConfiguredGoogleReviewUrl only returns true for usable configuration', () => {
      expect(hasConfiguredGoogleReviewUrl({ google_place_id: 'ChIJN1t_tDeuEmsRUsoyG83frY4' })).toBe(true);
      expect(hasConfiguredGoogleReviewUrl({ google_review_url: 'https://g.page/r/abc/review' })).toBe(true);
      expect(hasConfiguredGoogleReviewUrl({ google_review_url: 'https://example.com/x' })).toBe(false);
      expect(hasConfiguredGoogleReviewUrl({})).toBe(false);
    });
  });
});
