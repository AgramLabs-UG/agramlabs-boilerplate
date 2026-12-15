<?php
/**
 * Run `php -l` on every theme PHP file with the current PHP binary.
 *
 * Usage: composer lint:php
 *
 * @package Agramlabs_Starter
 */

$root    = dirname( __DIR__ );
$skip    = array( 'node_modules', 'vendor', 'create-theme', 'release', '.git' );
$failed  = 0;
$checked = 0;

$iterator = new RecursiveIteratorIterator(
	new RecursiveCallbackFilterIterator(
		new RecursiveDirectoryIterator( $root, FilesystemIterator::SKIP_DOTS ),
		static fn ( SplFileInfo $file ): bool => ! ( $file->isDir() && in_array( $file->getFilename(), $skip, true ) )
	)
);

foreach ( $iterator as $file ) {
	if ( 'php' !== $file->getExtension() ) {
		continue;
	}

	++$checked;
	$output = array();
	exec( escapeshellarg( PHP_BINARY ) . ' -d error_reporting=-1 -l ' . escapeshellarg( $file->getPathname() ) . ' 2>&1', $output, $code );

	if ( 0 !== $code ) {
		++$failed;
		fwrite( STDERR, implode( PHP_EOL, $output ) . PHP_EOL );
	}
}

printf( 'PHP %s: %d files checked, %d with errors.' . PHP_EOL, PHP_VERSION, $checked, $failed );
exit( $failed > 0 ? 1 : 0 );
