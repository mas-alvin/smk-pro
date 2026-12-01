@props([
    'title' => null,
    'systemIssue' => null,
])

<x-app-shell :title="$title" :systemIssue="$systemIssue">
    {{ $slot }}
</x-app-shell>
