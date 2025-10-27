export default async function processXpJob (data) {
  const { userId, totalXpEarned, game, betId } = data
  const { User } = global.dbModels // or use injected context

  try {
    const user = await User.findByPk(userId)
    if (!user) return console.warn(`User ${userId} not found`)

    const updatedXp = user.currentXp + totalXpEarned
    let newLevel = user.level

    // Level thresholds from your plan
    const xpThresholds = [
      0, 1000, 10000, 100000, 1000000, 4500000,
      12000000, 23000000, 58000000, 170000000
    ]

    for (let i = xpThresholds.length - 1; i >= 0; i--) {
      if (updatedXp >= xpThresholds[i]) {
        newLevel = i + 1
        break
      }
    }

    await user.update({
      currentXp: updatedXp,
      level: newLevel
    })

    console.log(`✅ Updated XP for user ${userId}: +${totalXpEarned} XP (Level ${newLevel})`)
  } catch (error) {
    console.error('❌ XP Job Failed:', error)
  }
}
