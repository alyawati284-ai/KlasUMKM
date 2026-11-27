<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

$isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off');
session_set_cookie_params([
    'lifetime' => 0, 'path' => '/', 'secure' => $isHttps,
    'httponly' => true, 'samesite' => 'Lax'
]);
session_start();

function respond(int $status, array $body): never {
    http_response_code($status);
    echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}
function body(): array {
    $raw = file_get_contents('php://input');
    if ($raw === '' || $raw === false) return [];
    $decoded = json_decode($raw, true);
    if (!is_array($decoded)) respond(400, ['ok'=>false,'message'=>'JSON request tidak valid.']);
    return $decoded;
}
function db(): PDO {
    static $pdo = null;
    if ($pdo instanceof PDO) return $pdo;
    $cfg = require __DIR__ . '/shared/config_database.php';
    $dsn = sprintf('mysql:host=%s;port=%d;dbname=%s;charset=%s', $cfg['host'], $cfg['port'], $cfg['database'], $cfg['charset']);
    try {
        $pdo = new PDO($dsn, $cfg['username'], $cfg['password'], [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]);
    } catch (Throwable $e) {
        respond(503, ['ok'=>false,'message'=>'Koneksi database gagal. Periksa shared/config_database.php dan jalankan database.sql.']);
    }
    return $pdo;
}
function currentUser(): ?array { return $_SESSION['user'] ?? null; }
function requireAuth(array $roles = []): array {
    $user = currentUser();
    if (!$user) respond(401, ['ok'=>false,'message'=>'Silakan login terlebih dahulu.']);
    if ($roles && !in_array($user['role'], $roles, true)) respond(403, ['ok'=>false,'message'=>'Akses tidak diizinkan.']);
    return $user;
}
function requireCsrf(): void {
    $sent = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
    $known = $_SESSION['csrf'] ?? '';
    if (!$sent || !$known || !hash_equals($known, $sent)) respond(419, ['ok'=>false,'message'=>'Token keamanan tidak valid. Muat ulang halaman dan coba lagi.']);
}
function uuid4(): string {
    $d = random_bytes(16); $d[6] = chr((ord($d[6]) & 0x0f) | 0x40); $d[8] = chr((ord($d[8]) & 0x3f) | 0x80);
    return vsprintf('%s%s-%s-%s-%s-%s%s%s', str_split(bin2hex($d), 4));
}
function cleanText(mixed $value, int $max = 190): string {
    $v = trim((string)$value);
    if ($v === '' || mb_strlen($v) > $max) respond(422, ['ok'=>false,'message'=>'Ada kolom wajib kosong atau terlalu panjang.']);
    return $v;
}
function validCategory(mixed $v, bool $nullable = false): ?string {
    if ($nullable && ($v === null || $v === '')) return null;
    $allowed = ['Kuliner','Perdagangan','Kerajinan','Jasa','Produksi'];
    if (!in_array($v, $allowed, true)) respond(422, ['ok'=>false,'message'=>'Kategori tidak valid.']);
    return $v;
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$action = $_GET['action'] ?? '';

try {
    if ($action === 'ping' && $method === 'GET') {
        $row = db()->query('SELECT VERSION() AS version')->fetch();
        respond(200, ['ok'=>true,'message'=>'PHP API dan database terhubung.','database_version'=>$row['version']]);
    }

    if ($action === 'csrf' && $method === 'GET') {
        if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(32));
        respond(200, ['ok'=>true,'csrf'=>$_SESSION['csrf']]);
    }

    if ($action === 'register' && $method === 'POST') {
        requireCsrf(); $in = body();
        $name = cleanText($in['name'] ?? '', 150);
        $email = strtolower(trim((string)($in['email'] ?? '')));
        $password = (string)($in['password'] ?? '');
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) respond(422, ['ok'=>false,'message'=>'Email tidak valid.']);
        if (strlen($password) < 8) respond(422, ['ok'=>false,'message'=>'Password minimal 8 karakter.']);
        $hash = password_hash($password, PASSWORD_DEFAULT);
        try {
            $q = db()->prepare("INSERT INTO users (public_id,name,email,password_hash,role) VALUES (?,?,?,?, 'pengguna')");
            $q->execute([uuid4(), $name, $email, $hash]);
        } catch (PDOException $e) {
            if ((string)$e->getCode() === '23000') respond(409, ['ok'=>false,'message'=>'Email sudah terdaftar.']);
            throw $e;
        }
        respond(201, ['ok'=>true,'message'=>'Akun Pengguna berhasil dibuat.']);
    }

    if ($action === 'login' && $method === 'POST') {
        requireCsrf(); $in = body();
        $email = strtolower(trim((string)($in['email'] ?? ''))); $password = (string)($in['password'] ?? '');
        $q = db()->prepare('SELECT id,public_id,name,email,password_hash,role FROM users WHERE email = ? LIMIT 1');
        $q->execute([$email]); $u = $q->fetch();
        if (!$u || !password_verify($password, $u['password_hash'])) respond(401, ['ok'=>false,'message'=>'Email atau password tidak sesuai.']);
        session_regenerate_id(true);
        $_SESSION['user'] = ['id'=>(int)$u['id'],'public_id'=>$u['public_id'],'name'=>$u['name'],'email'=>$u['email'],'role'=>$u['role']];
        $_SESSION['csrf'] = bin2hex(random_bytes(32));
        respond(200, ['ok'=>true,'user'=>$_SESSION['user'],'csrf'=>$_SESSION['csrf']]);
    }

    if ($action === 'logout' && $method === 'POST') {
        requireAuth(); requireCsrf(); $_SESSION = [];
        if (ini_get('session.use_cookies')) { $p = session_get_cookie_params(); setcookie(session_name(), '', time()-42000, $p['path'], $p['domain'] ?? '', $p['secure'], $p['httponly']); }
        session_destroy(); respond(200, ['ok'=>true,'message'=>'Logout berhasil.']);
    }

    if ($action === 'me' && $method === 'GET') {
        $u = currentUser();
        if (!$u) respond(200, ['ok'=>true,'authenticated'=>false]);
        if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(32));
        respond(200, ['ok'=>true,'authenticated'=>true,'user'=>$u,'csrf'=>$_SESSION['csrf']]);
    }

    if ($action === 'data' && $method === 'GET') {
        $u = requireAuth();
        if ($u['role'] === 'pengguna') {
            $q = db()->prepare('SELECT public_id AS id,nama_usaha AS namaUsaha,sumber_data AS sumberData,jenis_produk AS jenisProduk,bidang_usaha AS bidangUsaha,kategori_utama AS kategoriUtama,tenaga_kerja AS tenagaKerja,modal_usaha AS modalUsaha,kegiatan_utama AS kegiatanUtama,label_kategori AS labelKategori,status,submitted_by_name AS submittedBy,submitted_at AS submittedAt FROM umkm WHERE submitted_by = ? ORDER BY created_at DESC');
            $q->execute([$u['id']]);
        } else {
            $q = db()->query('SELECT public_id AS id,nama_usaha AS namaUsaha,sumber_data AS sumberData,jenis_produk AS jenisProduk,bidang_usaha AS bidangUsaha,kategori_utama AS kategoriUtama,tenaga_kerja AS tenagaKerja,modal_usaha AS modalUsaha,kegiatan_utama AS kegiatanUtama,label_kategori AS labelKategori,status,submitted_by_name AS submittedBy,submitted_at AS submittedAt FROM umkm ORDER BY created_at DESC');
        }
        respond(200, ['ok'=>true,'data'=>$q->fetchAll()]);
    }

    if ($action === 'data' && $method === 'POST') {
        $u = requireAuth(); requireCsrf(); $in = body();
        $id = uuid4(); $nama = cleanText($in['namaUsaha'] ?? ''); $produk = cleanText($in['jenisProduk'] ?? '');
        $bidang = cleanText($in['bidangUsaha'] ?? '', 120); $kategori = validCategory($in['kategoriUtama'] ?? null);
        $workers = filter_var($in['tenagaKerja'] ?? null, FILTER_VALIDATE_INT);
        $capital = filter_var($in['modalUsaha'] ?? null, FILTER_VALIDATE_FLOAT);
        if ($workers === false || $workers < 0 || $capital === false || $capital < 0) respond(422, ['ok'=>false,'message'=>'Jumlah tenaga kerja dan modal harus bernilai positif.']);
        $activity = cleanText($in['kegiatanUtama'] ?? '', 5000);
        $q = db()->prepare("INSERT INTO umkm (public_id,nama_usaha,sumber_data,jenis_produk,bidang_usaha,kategori_utama,tenaga_kerja,modal_usaha,kegiatan_utama,label_kategori,status,submitted_by,submitted_by_name,submitted_at) VALUES (?,?,?,?,?,?,?,?,?,NULL,'Belum diperiksa',?,?,NOW())");
        $q->execute([$id,$nama,'Pengajuan pengguna',$produk,$bidang,$kategori,$workers,$capital,$activity,$u['id'],$u['name']]);
        respond(201, ['ok'=>true,'id'=>$id,'message'=>'Data UMKM berhasil disimpan.']);
    }

    if ($action === 'data' && $method === 'PUT') {
        $u = requireAuth(['admin','superadmin']); requireCsrf(); $in = body();
        $id = cleanText($in['id'] ?? '', 64); $label = validCategory($in['labelKategori'] ?? null, true);
        $status = $in['status'] ?? 'Belum diperiksa';
        if (!in_array($status, ['Belum diperiksa','Sudah diperiksa'], true)) respond(422, ['ok'=>false,'message'=>'Status pemeriksaan tidak valid.']);
        $q = db()->prepare('UPDATE umkm SET label_kategori=?, status=? WHERE public_id=?'); $q->execute([$label,$status,$id]);
        if (!$q->rowCount()) respond(404, ['ok'=>false,'message'=>'Data UMKM tidak ditemukan atau tidak ada perubahan.']);
        respond(200, ['ok'=>true,'message'=>'Label dan status data berhasil diperbarui.']);
    }

    if ($action === 'data' && $method === 'DELETE') {
        requireAuth(['admin','superadmin']); requireCsrf(); $id = cleanText($_GET['id'] ?? '', 64);
        $q = db()->prepare('DELETE FROM umkm WHERE public_id=?'); $q->execute([$id]);
        if (!$q->rowCount()) respond(404, ['ok'=>false,'message'=>'Data UMKM tidak ditemukan.']);
        respond(200, ['ok'=>true,'message'=>'Data UMKM berhasil dihapus.']);
    }

    if ($action === 'import-legacy' && $method === 'POST') {
        requireAuth(['admin','superadmin']); requireCsrf(); $in = body();
        $records = $in['records'] ?? null;
        if (!is_array($records) || count($records) > 5000) respond(422, ['ok'=>false,'message'=>'Daftar data impor tidak valid.']);
        $pdo = db(); $pdo->beginTransaction(); $inserted = 0;
        try {
            $stmt = $pdo->prepare("INSERT INTO umkm (public_id,nama_usaha,sumber_data,jenis_produk,bidang_usaha,kategori_utama,tenaga_kerja,modal_usaha,kegiatan_utama,label_kategori,status,submitted_by_name) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)");
            foreach ($records as $r) {
                if (!is_array($r)) continue;
                // Mendukung format JSON lawas: business/product/field/workers/capital/activity/category/owner.
                $category = validCategory($r['labelKategori'] ?? $r['label'] ?? null, true);
                $main = validCategory($r['kategoriUtama'] ?? $r['category'] ?? 'Produksi');
                $status = (($r['status'] ?? '') === 'Sudah diperiksa') ? 'Sudah diperiksa' : 'Belum diperiksa';
                $stmt->execute([
                    (string)($r['id'] ?? uuid4()), cleanText($r['namaUsaha'] ?? $r['business'] ?? 'Tanpa nama'),
                    (string)($r['sumberData'] ?? 'Impor data lama'), cleanText($r['jenisProduk'] ?? $r['product'] ?? 'Belum diisi'),
                    cleanText($r['bidangUsaha'] ?? $r['field'] ?? 'Belum dikategorikan',120), $main,
                    max(0,(int)($r['tenagaKerja'] ?? $r['workers'] ?? 0)), max(0,(float)($r['modalUsaha'] ?? $r['capital'] ?? 0)),
                    cleanText($r['kegiatanUtama'] ?? $r['activity'] ?? 'Belum diisi',5000), $category, $status,
                    (string)($r['submittedBy'] ?? $r['owner'] ?? 'Impor data lama')
                ]); $inserted++;
            }
            $pdo->commit();
        } catch (Throwable $e) { $pdo->rollBack(); throw $e; }
        respond(200, ['ok'=>true,'inserted'=>$inserted,'message'=>"{$inserted} data berhasil diimpor."]);
    }

    if ($action === 'metrics' && $method === 'GET') {
        requireAuth(['admin','superadmin']);
        $pdo = db();
        $dataCount = (int)$pdo->query('SELECT COUNT(*) FROM umkm')->fetchColumn();
        $ready = (int)$pdo->query("SELECT COUNT(*) FROM umkm WHERE status='Sudah diperiksa' AND label_kategori IS NOT NULL")->fetchColumn();
        $cats = (int)$pdo->query("SELECT COUNT(DISTINCT label_kategori) FROM umkm WHERE status='Sudah diperiksa' AND label_kategori IS NOT NULL")->fetchColumn();
        $users = $u['role'] === 'superadmin' ? (int)$pdo->query('SELECT COUNT(*) FROM users')->fetchColumn() : null;
        respond(200, ['ok'=>true,'totalData'=>$dataCount,'dataSiapLatih'=>$ready,'jumlahKategori'=>$cats,'totalAkun'=>$users]);
    }

    if ($action === 'users' && $method === 'GET') {
        requireAuth(['superadmin']);
        $rows = db()->query('SELECT public_id AS id,name,email,role,created_at AS createdAt FROM users ORDER BY created_at DESC')->fetchAll();
        respond(200, ['ok'=>true,'users'=>$rows]);
    }

    if ($action === 'user-role' && $method === 'PUT') {
        requireAuth(['superadmin']); requireCsrf(); $in = body();
        $role = $in['role'] ?? ''; if (!in_array($role,['pengguna','admin','superadmin'],true)) respond(422,['ok'=>false,'message'=>'Peran tidak valid.']);
        $q = db()->prepare('UPDATE users SET role=? WHERE public_id=?'); $q->execute([$role,cleanText($in['id'] ?? '',64)]);
        if (!$q->rowCount()) respond(404,['ok'=>false,'message'=>'Akun tidak ditemukan atau peran tidak berubah.']);
        respond(200,['ok'=>true,'message'=>'Peran akun diperbarui.']);
    }

    respond(404, ['ok'=>false,'message'=>'Endpoint tidak ditemukan.']);
} catch (Throwable $e) {
    error_log('[KlasUMKM API] '.$e->getMessage());
    respond(500, ['ok'=>false,'message'=>'Terjadi kesalahan server. Periksa log PHP untuk detail.']);
}
