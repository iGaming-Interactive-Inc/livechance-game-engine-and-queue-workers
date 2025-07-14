'use strict'

export default (sequelize, DataTypes) => {
  const CustomMail = sequelize.define('CustomMail', {
    id: {
      autoIncrement: true,
      type: DataTypes.BIGINT,
      allowNull: false,
      primaryKey: true
    },
    receiverId: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true
    },
    receiverMail: {
      type: DataTypes.STRING,
      allowNull: false
    },
    subject: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    mail: {
      type: DataTypes.TEXT,
      allowNull: false
    }
  }, {
    sequelize,
    underscored: true,
    tableName: 'custom_mail',
    schema: 'public',
    timestamps: true
  })

  return CustomMail
}
