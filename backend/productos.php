<?php
require_once __DIR__ . '/config.php';

$IMG_DIR = __DIR__ . '/../images/productos/';
$IMG_REL = 'images/productos/';
$MAX_BYTES = 5 * 1024 * 1024;
$ALLOWED_MIME = ['image/jpeg' => 'jpg', 'image/png' => 'png'];

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $rows = $pdo->query('SELECT id, categoria, grupo, titulo, descripcion, precio, img, wa, orden FROM productos ORDER BY categoria, grupo, orden')->fetchAll();
    json_out($rows);
}

function guardar_imagen_subida($IMG_DIR, $IMG_REL, $ALLOWED_MIME, $MAX_BYTES, $idBase) {
    if (empty($_FILES['imagen']) || $_FILES['imagen']['error'] !== UPLOAD_ERR_OK) return null;
    $file = $_FILES['imagen'];
    if ($file['size'] > $MAX_BYTES) {
        json_out(['error' => 'La imagen supera el tamaño máximo (5MB)'], 400);
    }
    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $mime = $finfo->file($file['tmp_name']);
    if (!isset($ALLOWED_MIME[$mime])) {
        json_out(['error' => 'La imagen debe ser JPG o PNG'], 400);
    }
    $filename = $idBase . '-' . substr(bin2hex(random_bytes(4)), 0, 6) . '.' . $ALLOWED_MIME[$mime];
    if (!is_dir($IMG_DIR)) mkdir($IMG_DIR, 0755, true);
    if (!move_uploaded_file($file['tmp_name'], $IMG_DIR . $filename)) {
        json_out(['error' => 'No se pudo guardar la imagen'], 500);
    }
    return $IMG_REL . $filename;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    require_admin();
    check_csrf();

    $idExistente = trim($_POST['id'] ?? '');
    $titulo = trim($_POST['titulo'] ?? '');
    $descripcion = trim($_POST['descripcion'] ?? '');
    $precio = trim($_POST['precio'] ?? '');

    if ($titulo === '' || $descripcion === '' || $precio === '') {
        json_out(['error' => 'Faltan datos obligatorios'], 400);
    }
    if (mb_strlen($titulo) > 255 || mb_strlen($precio) > 64) {
        json_out(['error' => 'Algún campo excede el largo permitido'], 400);
    }

    // --- Editar producto existente ---
    if ($idExistente !== '') {
        $stmt = $pdo->prepare('SELECT id, img FROM productos WHERE id = ?');
        $stmt->execute([$idExistente]);
        $actual = $stmt->fetch();
        if (!$actual) json_out(['error' => 'El producto no existe'], 404);

        $imgPath = guardar_imagen_subida($IMG_DIR, $IMG_REL, $ALLOWED_MIME, $MAX_BYTES, $idExistente);
        $wa = 'Hola, quiero consultar por ' . $titulo;

        if ($imgPath) {
            $pdo->prepare('UPDATE productos SET titulo = ?, descripcion = ?, precio = ?, wa = ?, img = ? WHERE id = ?')
                ->execute([$titulo, $descripcion, $precio, $wa, $imgPath, $idExistente]);
            $viejo = __DIR__ . '/../' . $actual['img'];
            if (is_file($viejo)) @unlink($viejo);
        } else {
            $pdo->prepare('UPDATE productos SET titulo = ?, descripcion = ?, precio = ?, wa = ? WHERE id = ?')
                ->execute([$titulo, $descripcion, $precio, $wa, $idExistente]);
            $imgPath = $actual['img'];
        }

        json_out(['ok' => true, 'id' => $idExistente, 'img' => $imgPath, 'wa' => $wa]);
    }

    // --- Crear producto nuevo ---
    $categoria = trim($_POST['categoria'] ?? '');
    $grupo = trim($_POST['grupo'] ?? '');
    $grupo = $grupo === '' ? null : $grupo;

    $categoriasValidas = ['camaras', 'alarmas', 'accesos', 'grabadores'];
    if (!in_array($categoria, $categoriasValidas, true)) {
        json_out(['error' => 'Categoría inválida'], 400);
    }
    if ($grupo !== null && mb_strlen($grupo) > 128) {
        json_out(['error' => 'Algún campo excede el largo permitido'], 400);
    }

    $id = preg_replace('/[^a-z0-9]+/', '', strtolower(iconv('UTF-8', 'ASCII//TRANSLIT', $titulo))) . '-' . substr(bin2hex(random_bytes(4)), 0, 6);
    $imgPath = guardar_imagen_subida($IMG_DIR, $IMG_REL, $ALLOWED_MIME, $MAX_BYTES, $id);
    if (!$imgPath) {
        json_out(['error' => 'Falta la imagen del producto'], 400);
    }

    $stmt = $pdo->prepare('SELECT COALESCE(MAX(orden), -1) + 1 FROM productos WHERE categoria = ? AND grupo <=> ?');
    $stmt->execute([$categoria, $grupo]);
    $orden = (int) $stmt->fetchColumn();

    $wa = 'Hola, quiero consultar por ' . $titulo;

    $pdo->prepare('INSERT INTO productos (id, categoria, grupo, titulo, descripcion, precio, img, wa, orden) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
        ->execute([$id, $categoria, $grupo, $titulo, $descripcion, $precio, $imgPath, $wa, $orden]);

    json_out(['ok' => true, 'id' => $id, 'img' => $imgPath, 'wa' => $wa, 'orden' => $orden], 201);
}

if ($_SERVER['REQUEST_METHOD'] === 'DELETE') {
    require_admin();
    check_csrf();

    $input = json_decode(file_get_contents('php://input'), true) ?? [];
    $id = trim($input['id'] ?? '');
    if ($id === '') json_out(['error' => 'Falta el id'], 400);

    $stmt = $pdo->prepare('SELECT img FROM productos WHERE id = ?');
    $stmt->execute([$id]);
    $row = $stmt->fetch();
    if (!$row) json_out(['error' => 'El producto no existe'], 404);

    $pdo->prepare('DELETE FROM productos WHERE id = ?')->execute([$id]);
    $archivo = __DIR__ . '/../' . $row['img'];
    if (is_file($archivo)) @unlink($archivo);

    json_out(['ok' => true]);
}

json_out(['error' => 'Método no permitido'], 405);
