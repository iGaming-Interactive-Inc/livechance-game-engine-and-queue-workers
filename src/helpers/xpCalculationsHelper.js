export const calculateUserXp = async (UserModel, { userId, totalXpEarned, game, betId }) => {
  try {
    const user = await UserModel.findByPk(userId)
    if (!user) return { message: `User not found: ${userId}` }

    const updatedXp = parseFloat((user.currentXp || 0) + totalXpEarned).toFixed(4);
    let newLevel = user.level || 1

    // XP thresholds (can be moved to config later)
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

    // Update user record
    await user.update({
      currentXp: updatedXp,
      level: newLevel
    })

    console.log(`✅ XP updated for user ${userId} | +${totalXpEarned} XP | Level ${newLevel}`)

    return {
      message: 'XP Updated Successfully',
      userId,
      newLevel,
      totalXp: updatedXp,
      game,
      betId
    }
  } catch (err) {
    console.error('❌ XP Calculation Error:', err)
    return { message: 'XP Calculation Failed', error: err.message }
  }
}
