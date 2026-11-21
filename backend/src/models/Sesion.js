const mongoose = require('mongoose');

const sesionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    fecha: {
      type: Date,
      default: Date.now
    },
    rutina: {
      type: String,
      default: '',
      trim: true
    },
    peso: {
      type: Number,
      default: null
    },
    notas: {
      type: String,
      default: '',
      trim: true
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('Sesion', sesionSchema);
