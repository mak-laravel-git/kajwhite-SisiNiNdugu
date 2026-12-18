@props(['url'])
@php($brand = app(\App\Services\SettingsService::class))
<tr>
<td class="header">
<a href="{{ $url }}" style="display: inline-block;">
<img src="{{ url($brand->logoUrl()) }}" class="logo" alt="{{ $brand->organization()['name'] }}" height="64" style="height: 64px; width: auto; max-height: 64px;">
<br>
<span class="brand-name">{{ $brand->organization()['name'] }}</span>
</a>
</td>
</tr>
