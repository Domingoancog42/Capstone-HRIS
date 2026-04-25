<?php
/**
 * Environment Variable Loader
 *
 * Reads key=value pairs from the .env file and makes them available
 * through getenv() and $_ENV. Existing environment variables are
 * never overwritten, so real server-level values take precedence.
 */

function loadEnvironmentFile(string $filePath): void
{
    if (!is_file($filePath) || !is_readable($filePath)) {
        return;
    }

    $lines = file($filePath, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);

    if ($lines === false) {
        return;
    }

    foreach ($lines as $line) {
        $trimmedLine = trim($line);

        if ($trimmedLine === '' || str_starts_with($trimmedLine, '#')) {
            continue;
        }

        $equalsPosition = strpos($trimmedLine, '=');

        if ($equalsPosition === false) {
            continue;
        }

        $key = trim(substr($trimmedLine, 0, $equalsPosition));
        $value = trim(substr($trimmedLine, $equalsPosition + 1));

        if ($key === '') {
            continue;
        }

        // Do not overwrite existing env variables (server-level config wins)
        if (getenv($key) !== false) {
            continue;
        }

        putenv("{$key}={$value}");
        $_ENV[$key] = $value;
    }
}

function env(string $key, string $default = ''): string
{
    $value = getenv($key);

    return $value !== false ? $value : $default;
}

// Auto-load the .env file when this helper is first included.
loadEnvironmentFile(__DIR__ . '/.env');
