'use client'
import { motion } from 'framer-motion'
// PageWrapper removed to fix double-wrap bug

export default function RoadmapPage() {
  const roadmapItems = [
    {
      quarter: 'Q2 2026',
      status: 'In Progress',
      color: 'from-[var(--pop-coral)] to-[var(--pop-amber)]',
      items: [
        '✓ User authentication & profiles',
        '✓ Meal logging and tracking',
        '✓ Workout planning',
        'AI nutrition recommendations',
      ],
    },
    {
      quarter: 'Q3 2026',
      status: 'Planned',
      color: 'from-purple-400 to-pink-500',
      items: [
        'Social features & friend challenges',
        'Advanced analytics dashboard',
        'Mobile app launch',
        'Integration with wearables',
      ],
    },
    {
      quarter: 'Q4 2026',
      status: 'Planned',
      color: 'from-[var(--pop-cyan)] to-[var(--pop-violet)]',
      items: [
        'AI meal plan generator',
        'Personalized supplement recommendations',
        'Offline mode support',
        'Smart notifications',
      ],
    },
    {
      quarter: 'Q1 2027',
      status: 'Planned',
      color: 'from-blue-400 to-indigo-500',
      items: [
        'Community challenges & competitions',
        'Professional coach network',
        'Advanced health metrics',
        'Integration with health platforms',
      ],
    },
  ]

  const statusPillStyle = {
    'In Progress': 'bg-[var(--pop-cyan-soft)] text-[var(--accent-deep)] border-[var(--accent)]',
    'Planned': 'bg-[var(--track)] text-[var(--text-muted)] border-[var(--border)]',
  }

  const features = [
    { emoji: '🤖', name: 'AI Coaching', description: 'Personalized guidance powered by AI' },
    { emoji: '📸', name: 'Food Detection', description: 'Scan meals for instant nutrition data' },
    { emoji: '📈', name: 'Forecasting', description: 'Predict health outcomes with ML' },
    { emoji: '🏆', name: 'Gamification', description: 'Earn badges and compete with friends' },
    { emoji: '📱', name: 'Mobile App', description: 'Native iOS and Android apps' },
    { emoji: '⌚', name: 'Wearables', description: 'Sync with Apple Watch, Fitbit, etc.' },
  ]

  return (
      <div className="min-h-screen bg-gradient-to-b from-[var(--bg-primary)] to-[var(--bg-primary)] p-4">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="mb-12 text-center">
            <h1 className="text-3xl sm:text-5xl font-bold break-words text-[var(--text-primary)] mb-2">🗺️ Our Roadmap</h1>
            <p className="text-[var(--text-muted)]">Here's what we're building for NutriAI in 2026 and beyond</p>
          </div>

          {/* Timeline */}
          <div className="mb-16">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
              {roadmapItems.map((quarter, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.1 }}
                  className="relative"
                >
                  {/* Vertical Line */}
                  {idx < roadmapItems.length - 1 && (
                    <div className="hidden md:block absolute top-20 left-full w-full h-0.5 bg-gradient-to-r from-[var(--border)] to-transparent" />
                  )}

                  <div className="p-6 rounded-xl border border-[var(--card-border)] bg-[var(--bg-card)]">
                    {/* Status Badge */}
                    <div className={`inline-block px-3 py-1 rounded-full text-sm font-semibold mb-3 border ${statusPillStyle[quarter.status] || 'bg-[var(--track)] text-[var(--text-muted)] border-[var(--border)]'}`}>
                      {quarter.status}
                    </div>

                    {/* Quarter */}
                    <h3 className="text-2xl font-bold text-[var(--text-primary)] mb-4">{quarter.quarter}</h3>

                    {/* Items */}
                    <ul className="space-y-2">
                      {quarter.items.map((item, i) => (
                        <li key={i} className="text-[var(--text-muted)] text-sm flex items-start">
                          <span className="mr-2">{item.startsWith('✓') ? '✅' : '◻️'}</span>
                          {item.replace('✓ ', '')}
                        </li>
                      ))}
                    </ul>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Features Spotlight */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="mb-16"
          >
            <h2 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)] mb-8 text-center">✨ Upcoming Features</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {features.map((feature, idx) => (
                <div
                  key={idx}
                  className="p-6 rounded-xl border border-[var(--card-border)] bg-[var(--bg-card)] hover:bg-[var(--track)] transition-all backdrop-blur-sm text-center"
                >
                  <div className="text-4xl mb-3">{feature.emoji}</div>
                  <h3 className="text-lg font-bold text-[var(--text-primary)] mb-2">{feature.name}</h3>
                  <p className="text-[var(--text-muted)] text-sm">{feature.description}</p>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Newsletter CTA */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="p-6 rounded-xl border border-[var(--pop-coral)]/30 bg-[var(--pop-coral)]/10 backdrop-blur-sm text-center"
          >
            <h3 className="text-2xl font-bold text-[var(--text-primary)] mb-2">📬 Stay Updated</h3>
            <p className="text-[var(--text-muted)] mb-6">There&apos;s no newsletter signup yet — email us and we&apos;ll let you know when new features launch.</p>
            <div className="flex justify-center">
              <a
                href="mailto:careers@nutriai.com?subject=Keep%20me%20posted%20on%20NutriAI%20updates"
                className="px-6 py-3 bg-gradient-to-r from-[var(--pop-coral)] via-[var(--pop-amber)] to-[var(--pop-violet)] text-white rounded-lg font-semibold hover:opacity-90 transition-all"
              >
                Email us to stay updated
              </a>
            </div>
          </motion.div>
        </motion.div>
      </div>
  )
}
