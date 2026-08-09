-- SMB - Esquema MySQL
-- Ejecutar: mysql -u root -p < database/schema.sql

CREATE DATABASE IF NOT EXISTS SMB;
USE SMB;

CREATE TABLE usuarios (
    id_usuario    INT AUTO_INCREMENT PRIMARY KEY,
    nombre        VARCHAR(50)  NOT NULL,
    email         VARCHAR(100) UNIQUE NOT NULL,
    contrasena    VARCHAR(255) NOT NULL,
    edad          INT          NOT NULL,
    objetivo      VARCHAR(30)  NOT NULL,
    fecha_registro DATE        NOT NULL
);

CREATE TABLE rutinas (
    id_rutina     INT AUTO_INCREMENT PRIMARY KEY,
    nombre        VARCHAR(60)  NOT NULL,
    nivel         VARCHAR(20)  NOT NULL,
    duracion_min  INT          NOT NULL,
    descripcion   VARCHAR(255)
);

CREATE TABLE ejercicios (
    id_ejercicio  INT AUTO_INCREMENT PRIMARY KEY,
    nombre        VARCHAR(60)  NOT NULL,
    grupo_muscular VARCHAR(40) NOT NULL,
    series        INT          NOT NULL,
    repeticiones  INT          NOT NULL,
    descripcion   VARCHAR(255),
    id_rutina     INT,
    CONSTRAINT fk_rutina FOREIGN KEY (id_rutina) REFERENCES rutinas(id_rutina)
);

CREATE TABLE progreso (
    id_progreso   INT AUTO_INCREMENT PRIMARY KEY,
    id_usuario    INT  NOT NULL,
    id_rutina     INT  NOT NULL,
    fecha         DATE NOT NULL,
    completado    TINYINT(1) NOT NULL DEFAULT 0,
    CONSTRAINT fk_prog_usuario FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario),
    CONSTRAINT fk_prog_rutina  FOREIGN KEY (id_rutina)  REFERENCES rutinas(id_rutina)
);

CREATE TABLE streaks (
    id_streak     INT AUTO_INCREMENT PRIMARY KEY,
    id_usuario    INT NOT NULL,
    racha_actual  INT NOT NULL DEFAULT 0,
    racha_maxima  INT NOT NULL DEFAULT 0,
    ultima_fecha  DATE,
    CONSTRAINT fk_streak_usuario FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario)
);

CREATE TABLE mensajes_motivacionales (
    id_mensaje    INT AUTO_INCREMENT PRIMARY KEY,
    mensaje       VARCHAR(300) NOT NULL,
    autor         VARCHAR(80)
);

CREATE TABLE libros (
    id_libro      INT AUTO_INCREMENT PRIMARY KEY,
    titulo        VARCHAR(100) NOT NULL,
    autor         VARCHAR(80)  NOT NULL,
    categoria     VARCHAR(40)  NOT NULL,
    descripcion   VARCHAR(255)
);

CREATE TABLE recordatorios (
    id_recordatorio INT AUTO_INCREMENT PRIMARY KEY,
    id_usuario      INT          NOT NULL,
    titulo          VARCHAR(80)  NOT NULL,
    hora            TIME         NOT NULL,
    dias            VARCHAR(50)  NOT NULL,
    activo          TINYINT(1)   NOT NULL DEFAULT 1,
    CONSTRAINT fk_rec_usuario FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario)
);

-- Datos de ejemplo
INSERT INTO usuarios (nombre, email, contrasena, edad, objetivo, fecha_registro) VALUES
('Gabriel Muñoz',  'gabo@smb.com',    '1234', 20, 'tonificar',   '2026-01-10'),
('Laura Rios',     'laura@smb.com',   '1234', 25, 'bajar_peso',  '2026-01-15'),
('Carlos Perez',   'carlos@smb.com',  '1234', 30, 'ganar_masa',  '2026-02-01');

INSERT INTO rutinas (nombre, nivel, duracion_min, descripcion) VALUES
('Fullbody Principiante',  'principiante', 30, 'Rutina de cuerpo completo para comenzar'),
('Tren Superior Medio',    'intermedio',   45, 'Enfocada en pecho, espalda y hombros'),
('Piernas Avanzado',       'avanzado',     60, 'Rutina intensa de tren inferior');

INSERT INTO ejercicios (nombre, grupo_muscular, series, repeticiones, descripcion, id_rutina) VALUES
('Sentadilla',        'piernas',  4, 12, 'Posición neutral de espalda',        1),
('Flexiones',         'pecho',    3, 15, 'Codos a 45 grados del cuerpo',       1),
('Peso muerto',       'espalda',  4, 10, 'Mantener espalda recta en todo momento', 3),
('Press banca',       'pecho',    4, 10, 'Bajar la barra hasta el pecho',      2),
('Dominadas',         'espalda',  3, 8,  'Agarre prono, ancho de hombros',     2);

INSERT INTO progreso (id_usuario, id_rutina, fecha, completado) VALUES
(1, 1, '2026-05-01', 1),
(1, 1, '2026-05-02', 1),
(1, 2, '2026-05-03', 1),
(2, 1, '2026-05-01', 1),
(2, 1, '2026-05-04', 0);

INSERT INTO mensajes_motivacionales (mensaje, autor) VALUES
('El único mal entrenamiento es el que no hiciste.', NULL),
('Tu cuerpo puede hacerlo. Convence a tu mente.',    NULL),
('Cada repetición te acerca a la mejor versión de ti.', NULL);

INSERT INTO libros (titulo, autor, categoria, descripcion) VALUES
('Atomic Habits',        'James Clear',     'habitos',   'Cómo construir buenos hábitos y eliminar los malos'),
('El poder del ahora',   'Eckhart Tolle',   'mentalidad','Vivir en el presente como base del bienestar'),
('Can''t Hurt Me',       'David Goggins',   'motivacion','Historia de superación y disciplina mental');

INSERT INTO recordatorios (id_usuario, titulo, hora, dias, activo) VALUES
(1, 'Entrenamiento mañana', '06:30:00', 'lunes,miercoles,viernes', 1),
(2, 'Meditación',           '07:00:00', 'todos',                   1),
(3, 'Estiramientos noche',  '21:00:00', 'lunes,martes,jueves',     0);
