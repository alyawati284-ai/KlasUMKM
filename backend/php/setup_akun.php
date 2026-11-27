<?php
// Jalankan sekali dari terminal: php backend/php/setup_akun.php
if (PHP_SAPI !== 'cli') { http_response_code(403); exit("Jalankan file ini melalui PHP CLI, bukan browser.\n"); }
$config = require __DIR__ . '/shared/config_database.php';
$dsn = sprintf('mysql:host=%s;port=%d;dbname=%s;charset=%s', $config['host'], $config['port'], $config['database'], $config['charset']);
try {
    $pdo = new PDO($dsn, $config['username'], $config['password'], [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
} catch (Throwable $e) { fwrite(STDERR, "Koneksi database gagal. Impor database.sql dan periksa shared/config_database.php.\n"); exit(1); }
$name = trim(readline('Nama Super Admin: '));
$email = strtolower(trim(readline('Email Super Admin: ')));
$password = '';
if (function_exists('shell_exec')) { /* Tidak diperlukan; input password diminta secara interaktif. */ }
$password = trim(readline('Password (minimal 10 karakter): '));
if (mb_strlen($name) < 3 || !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($password) < 10) {
    fwrite(STDERR, "Nama/email/password tidak memenuhi syarat.\n"); exit(1);
}
$stmt = $pdo->prepare("INSERT INTO users (public_id,name,email,password_hash,role) VALUES (?,?,?,?, 'superadmin')");
try {
    $stmt->execute([bin2hex(random_bytes(16)), $name, $email, password_hash($password, PASSWORD_DEFAULT)]);
    echo "Akun Super Admin berhasil dibuat. Simpan kredensial dengan aman.\n";
} catch (PDOException $e) {
    fwrite(STDERR, "Gagal membuat akun. Pastikan email belum terdaftar.\n"); exit(1);
}
