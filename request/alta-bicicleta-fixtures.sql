\set ON_ERROR_STOP on

DO $$
BEGIN
    IF current_database() <> 'ciclohub_flota_test' THEN
        RAISE EXCEPTION 'Base de datos incorrecta';
    END IF;
END
$$;

BEGIN;

TRUNCATE TABLE
    estancias_bicicleta,
    puntos_anclaje,
    bicicletas,
    estaciones,
    gestores_flota;

-- Gestores de prueba
INSERT INTO gestores_flota (id, plan, activo)
VALUES
    ('550e8400-e29b-41d4-a716-446655441001', 'BASICO', true),
    ('550e8400-e29b-41d4-a716-446655441002', 'BASICO', true),
    ('550e8400-e29b-41d4-a716-446655441003', 'PREMIUM', true);

-- Estaciones de prueba
INSERT INTO estaciones (id, gestor_id, direccion, lat, lon, estado)
VALUES
    ('550e8400-e29b-41d4-a716-446655442001',
     '550e8400-e29b-41d4-a716-446655441001',
     'Estación libre', 37.98, -1.12, 'OPERATIVA'),

    ('550e8400-e29b-41d4-a716-446655442002',
     '550e8400-e29b-41d4-a716-446655441001',
     'Estación llena', 37.99, -1.12, 'OPERATIVA'),

    ('550e8400-e29b-41d4-a716-446655442003',
     '550e8400-e29b-41d4-a716-446655441002',
     'Estación Básico límite', 37.98, -1.11, 'OPERATIVA'),

    ('550e8400-e29b-41d4-a716-446655442004',
     '550e8400-e29b-41d4-a716-446655441003',
     'Estación Premium', 37.98, -1.10, 'OPERATIVA');

-- Diez anclajes por estación
INSERT INTO puntos_anclaje
    (id, estacion_id, numero, estado, bicicleta_id)
SELECT
    gen_random_uuid(),
    e.id,
    n.numero,
    'HABILITADO',
    NULL
FROM estaciones e
CROSS JOIN generate_series(1, 10) AS n(numero);

-- Diez bicicletas disponibles en la estación llena
INSERT INTO bicicletas
    (id, gestor_id, codigo, modelo, estado, fecha_alta)
SELECT
    gen_random_uuid(),
    '550e8400-e29b-41d4-a716-446655441001',
    'FULL-' || n.numero,
    'Bicicleta previa',
    'DISPONIBLE',
    now() - interval '1 day'
FROM generate_series(1, 10) AS n(numero);

-- Ocupar los anclajes de la estación llena
UPDATE puntos_anclaje p
SET bicicleta_id = b.id
FROM bicicletas b
WHERE p.estacion_id = '550e8400-e29b-41d4-a716-446655442002'
  AND b.codigo = 'FULL-' || p.numero;

-- Estancias de las bicicletas ancladas
INSERT INTO estancias_bicicleta
    (id, bicicleta_id, estacion_id, fecha_inicio, fecha_fin)
SELECT
    gen_random_uuid(),
    bicicleta_id,
    estacion_id,
    now() - interval '1 day',
    NULL
FROM puntos_anclaje
WHERE bicicleta_id IS NOT NULL;

-- 99 bicicletas alquiladas para Básico
-- 100 bicicletas alquiladas para Premium
INSERT INTO bicicletas
    (id, gestor_id, codigo, modelo, estado, fecha_alta)
SELECT
    gen_random_uuid(),
    g.gestor_id::uuid,
    g.prefijo || n.numero,
    'Bicicleta previa',
    'ALQUILADA',
    now() - interval '1 day'
FROM (
    VALUES
        ('550e8400-e29b-41d4-a716-446655441002', 99, 'BASICO-'),
        ('550e8400-e29b-41d4-a716-446655441003', 100, 'PREMIUM-')
) AS g(gestor_id, cantidad, prefijo)
CROSS JOIN LATERAL generate_series(1, g.cantidad) AS n(numero);

-- Histórico de las bicicletas actualmente alquiladas
INSERT INTO estancias_bicicleta
    (id, bicicleta_id, estacion_id, fecha_inicio, fecha_fin)
SELECT
    gen_random_uuid(),
    b.id,
    e.id,
    b.fecha_alta,
    now() - interval '30 minutes'
FROM bicicletas b
JOIN estaciones e ON e.gestor_id = b.gestor_id
WHERE b.estado = 'ALQUILADA';

COMMIT;