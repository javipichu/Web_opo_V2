-- Flag para forzar al usuario a cambiar su contraseña en el siguiente login.
-- Se activa cuando un admin restablece la contraseña del usuario.

ALTER TABLE users ADD COLUMN must_change_password INTEGER NOT NULL DEFAULT 0;
