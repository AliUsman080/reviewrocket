/**
 * ReviewRocket Telemetry Charts Integration (Chart.js)
 * "Paper & Ink" light palette: Ink (#14212E), Rocket Red (#D8262C), Pine (#1F6F5C), Gold (#B47A20)
 */

let ratingDistributionChart = null;
let sentimentDonutChart = null;

function renderTelemetryCharts(metrics) {
  if (!metrics || !window.Chart) return;

  const starDist = metrics.starDistribution || { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };

  // 1. Rating Distribution Bar Chart
  const ctxBar = document.getElementById('ratingsChart');
  if (ctxBar) {
    if (ratingDistributionChart) ratingDistributionChart.destroy();

    ratingDistributionChart = new Chart(ctxBar, {
      type: 'bar',
      data: {
        labels: ['5 Stars ★', '4 Stars ★', '3 Stars ★', '2 Stars ★', '1 Star ★'],
        datasets: [{
          label: 'Customer Ratings',
          data: [starDist[5], starDist[4], starDist[3], starDist[2], starDist[1]],
          backgroundColor: [
            '#1f6f5c', // 5-Star Pine
            '#3f8b76', // 4-Star Pine light
            '#14212e', // 3-Star Ink
            '#b47a20', // 2-Star Gold
            '#d8262c'  // 1-Star Rocket Red
          ],
          borderColor: [
            '#145242',
            '#1f6f5c',
            '#0b1620',
            '#8a5a12',
            '#b91e23'
          ],
          borderWidth: 1.5,
          borderRadius: 8
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#14212e',
            titleFont: { family: 'Plus Jakarta Sans', weight: 'bold' },
            bodyFont: { family: 'Plus Jakarta Sans' },
            padding: 10,
            cornerRadius: 8,
            borderColor: '#d8262c',
            borderWidth: 1
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            grid: {
              color: '#efe8da'
            },
            ticks: {
              precision: 0,
              font: { family: 'Plus Jakarta Sans', size: 11, weight: '600' },
              color: '#64748b'
            }
          },
          x: {
            grid: { display: false },
            ticks: {
              font: { family: 'Plus Jakarta Sans', weight: '700', size: 11 },
              color: '#0f172a'
            }
          }
        }
      }
    });
  }

  // 2. Sentiment / Routing Split Donut Chart
  const ctxDonut = document.getElementById('sentimentChart');
  if (ctxDonut) {
    if (sentimentDonutChart) sentimentDonutChart.destroy();

    const boosted = metrics.googleRedirects || 0;
    const deflected = metrics.internalDeflections || 0;

    sentimentDonutChart = new Chart(ctxDonut, {
      type: 'doughnut',
      data: {
        labels: ['Google Boosted (Public 5★)', 'Shielded Friction (Private Resolv)'],
        datasets: [{
          data: [boosted, deflected],
          backgroundColor: ['#14212e', '#d8262c'],
          hoverBackgroundColor: ['#0b1620', '#b91e23'],
          borderColor: '#ffffff',
          borderWidth: 3,
          hoverOffset: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              boxWidth: 12,
              font: { family: 'Plus Jakarta Sans', size: 11, weight: '700' },
              padding: 12,
              color: '#334155'
            }
          },
          tooltip: {
            backgroundColor: '#14212e',
            titleFont: { family: 'Plus Jakarta Sans', weight: 'bold' },
            bodyFont: { family: 'Plus Jakarta Sans' },
            padding: 10,
            cornerRadius: 8,
            borderColor: '#d8262c',
            borderWidth: 1
          }
        },
        cutout: '68%'
      }
    });
  }
}
