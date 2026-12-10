<?php

use Kirby\Cms\App as Kirby;

Kirby::plugin('villa1203/archives-hero', [
    'fieldMethods' => [
        'toFileUrl' => function ($field, $width = null) {
            $file = $field->toFile();
            if (!$file) {
                return null;
            }

            $width = (int) $width;
            if ($width > 0) {
                return $file->resize($width)->url();
            }

            return $file->url();
        },
    ],
]);
