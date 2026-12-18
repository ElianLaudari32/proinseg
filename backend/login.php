<?php
require_once __DIR__ . '/config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_out(['error' => 'Método no permitido'], 405);
}

$input = json_decode(file_get_contents('php://input'), true) ?? [];
$usuario = trim($input['usuario'] ?? '');
$password = $input['password'] ?? '';

if ($usuario === '' || $password === '') {
    json_out(['error' => 'Faltan datos'], 400);
}

const MAX_INTENTOS = 5;
const BLOQUEO_MINUTOS = 15;

$stmt = $pdo->prepare('SELECT intentos, bloqueado_hasta FROM login_intentos WHERE usuario = ?');
$stmt->execute([$usuario]);
$intento = $stmt->fetch();

if ($intento && $intento['bloqueado_hasta'] && strtotime($intento['bloqueado_hasta']) > time()) {
    json_out(['error' => 'Cuenta bloqueada temporalmente por intentos fallidos. Probá de nuevo en unos minutos.'], 429);
}

$stmt = $pdo->prepare('SELECT id, password_hash FROM admin_users WHERE usuario = ?');
$stmt->execute([$usuario]);
$admin = $stmt->fetch();

if (!$admin || !password_verify($password, $admin['password_hash'])) {
    $intentos = ($intento['intentos'] ?? 0) + 1;
    $bloqueadoHasta = $intentos >= MAX_INTENTOS ? date('Y-m-d H:i:s', time() + BLOQUEO_MINUTOS * 60) : null;
    $pdo->prepare('INSERT INTO login_intentos (usuario, intentos, bloqueado_hasta) VALUES (?, ?, ?)
                    ON DUPLICATE KEY UPDATE intentos = ?, bloqueado_hasta = ?')
        ->execute([$usuario, $intentos, $bloqueadoHasta, $intentos, $bloqueadoHasta]);
    json_out(['error' => 'Usuario o contraseña incorrectos'], 401);
}

$pdo->prepare('DELETE FROM login_intentos WHERE usuario = ?')->execute([$usuario]);

session_regenerate_id(true);
$_SESSION['admin_id'] = $admin['id'];
$_SESSION['csrf_token'] = bin2hex(random_bytes(32));

json_out(['ok' => true, 'csrf_token' => $_SESSION['csrf_token']]);
