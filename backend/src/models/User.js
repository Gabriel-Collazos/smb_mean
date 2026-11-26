const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    nombre: {
      type: String,
      required: [true, 'El nombre es obligatorio'],
      trim: true
    },
    correo: {
      type: String,
      required: [true, 'El correo electrónico es obligatorio'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Por favor proporciona un formato de correo electrónico válido']
    },
    password: {
      type: String,
      required: [true, 'La contraseña es obligatoria'],
      minlength: [6, 'La contraseña debe tener al menos 6 caracteres']
    },
    fechaNacimiento: {
      type: Date,
      default: null
    },
    peso: {
      type: Number,
      min: [20, 'El peso mínimo permitido es 20 kg'],
      max: [400, 'El peso máximo permitido es 400 kg'],
      default: null
    },
    objetivoPersonal: {
      type: String,
      trim: true,
      maxlength: [120, 'El objetivo personal no puede exceder los 120 caracteres'],
      default: 'Crear hábitos saludables'
    },
    objetivo: {
      type: String,
      trim: true,
      maxlength: [120, 'El objetivo no puede exceder los 120 caracteres'],
      default: 'Crear hábitos saludables'
    }
  },
  {
    timestamps: true
  }
);

// Hash de contraseña antes de guardar
userSchema.pre('save', async function () {
  if (!this.isModified('password')) {
    return;
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Método para comparar contraseñas
userSchema.methods.compararPassword = async function (passwordIngresada) {
  return await bcrypt.compare(passwordIngresada, this.password);
};

module.exports = mongoose.model('User', userSchema);
