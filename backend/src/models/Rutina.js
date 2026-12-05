const mongoose = require('mongoose');

const ejercicioSchema = new mongoose.Schema(
  {
    nombre: {
      type: String,
      required: [true, 'El nombre del ejercicio es obligatorio'],
      trim: true
    },
    series: {
      type: Number,
      required: [true, 'El número de series es obligatorio'],
      min: [1, 'Las series deben ser al menos 1'],
      max: [100, 'Las series no pueden superar 100'],
      default: 4
    },
    repeticiones: {
      type: Number,
      required: [true, 'El número de repeticiones es obligatorio'],
      min: [1, 'Las repeticiones deben ser al menos 1'],
      max: [1000, 'Las repeticiones no pueden superar 1000'],
      default: 12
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
