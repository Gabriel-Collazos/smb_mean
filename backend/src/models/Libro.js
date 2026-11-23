const mongoose = require('mongoose');

const libroSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    titulo: {
      type: String,
      required: [true, 'El título del libro es obligatorio'],
      trim: true
    },
    autor: {
      type: String,
      default: '',
      trim: true
    },
    categoria: {
      type: String,
      default: '',
      trim: true
    },
    descripcion: {
      type: String,
      default: '',
      trim: true
    },
    estado: {
      type: String,
      enum: ['pendiente', 'leyendo', 'terminado'],
      default: 'pendiente'
    }
  },
  {
    timestamps: true
  }
);

libroSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('Libro', libroSchema);
