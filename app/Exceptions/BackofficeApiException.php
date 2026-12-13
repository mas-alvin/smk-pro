<?php
// PATH: smk/app/Exceptions/BackofficeApiException.php  (FILE BARU)

namespace App\Exceptions;

use RuntimeException;
use Throwable;

/**
 * Gagal memanggil API backoffice (jaringan putus, 401, 5xx, format salah).
 * $status = HTTP status dari backoffice, 0 bila tidak ada response sama sekali.
 */
class BackofficeApiException extends RuntimeException
{
    public function __construct(string $message, public readonly int $status = 0, ?Throwable $previous = null)
    {
        parent::__construct($message, $status, $previous);
    }
}