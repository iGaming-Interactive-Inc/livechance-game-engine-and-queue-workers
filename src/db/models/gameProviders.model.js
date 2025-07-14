'use strict'

export default (sequelize, DataTypes) => {
  const GameProvider = sequelize.define('GameProvider', {
    id: {
      autoIncrement: true,
      type: DataTypes.BIGINT,
      allowNull: false,
      primaryKey: true
    },
    code: {
      type: DataTypes.STRING,
      allowNull: true
    },
    restrictedTerritories: {
      type: DataTypes.JSONB,
      allowNull: true
    },
    gameAggregatorId: {
      type: DataTypes.BIGINT,
      allowNull: false
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false
    },
    logo: {
      type: DataTypes.STRING,
      allowNull: true
    },
    status: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true
    }
  }, {
    sequelize,
    underscored: true,
    tableName: 'game_providers',
    schema: 'public',
    timestamps: true
  })
  GameProvider.associate = function (model) {
    GameProvider.belongsTo(model.GameAggregator, {
      foreignKey: 'gameAggregatorId'
    })
  }

  return GameProvider
}
