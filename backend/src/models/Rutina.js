const mongoose = require('mongoose');

const ejercicioSchema = new mongoose.Schema(
  {
    nombre: {
      type: String,
      required: [true, 'El nombre del ejercicio es obligatorio'],
      trim: true
    },
    series: {
      type: mongoose.Schema.Types.Mixed,
      default: 0
    },
    repeticiones: {
      type: mongoose.Schema.Types.Mixed,
      default: 0
    },
    notas: {
      type: String,
      default: '',
      trim: true
    }
  },
  { _id: false }
);

const rutinaSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    nombre: {
      type: String,
      required: [true, 'El nombre de la rutina es obligatorio'],
      trim: true
    },
    descripcion: {
      type: String,
      default: '',
      trim: true
    },
    ejercicios: [ejercicioSchema]
  },
  {
    timestamps: true
  }
);

rutinaSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('Rutina', rutinaSchema);
