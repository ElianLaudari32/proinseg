<?php
require_once __DIR__ . '/config.php';

if (empty($_SESSION['admin_id'])) {
    json_out(['admin' => false]);
}

if (empty($_SESSION['csrf_token'])) {
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
}

json_out(['admin' => true, 'csrf_token' => $_SESSION['csrf_token']]);
