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
      min: [20, 'El peso mínimo permitido es 20 kg'],
      max: [400, 'El peso máximo permitido es 400 kg'],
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

sesionSchema.index({ userId: 1, fecha: -1 });

module.exports = mongoose.model('Sesion', sesionSchema);
