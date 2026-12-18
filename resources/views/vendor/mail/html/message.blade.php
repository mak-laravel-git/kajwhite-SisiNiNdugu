@php($org = app(\App\Services\SettingsService::class)->organization())
<x-mail::layout>
{{-- Header --}}
<x-slot:header>
<x-mail::header :url="config('app.url')">
{{ $org['name'] }}
</x-mail::header>
</x-slot:header>

{{-- Body --}}
{!! $slot !!}

{{-- Subcopy --}}
@isset($subcopy)
<x-slot:subcopy>
<x-mail::subcopy>
{!! $subcopy !!}
</x-mail::subcopy>
</x-slot:subcopy>
@endisset

{{-- Footer --}}
<x-slot:footer>
<x-mail::footer>
**{{ $org['name'] }}**<br>
@if ($org['email'] !== '')
{{ $org['email'] }}@if (count($org['phones']) > 0) · {{ implode(' · ', $org['phones']) }}@endif<br>
@elseif (count($org['phones']) > 0)
{{ implode(' · ', $org['phones']) }}<br>
@endif
© {{ date('Y') }} {{ $org['name'] }}. {{ __('All rights reserved.') }}
</x-mail::footer>
</x-slot:footer>
</x-mail::layout>
