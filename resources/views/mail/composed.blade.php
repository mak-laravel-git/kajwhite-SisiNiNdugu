<x-mail::message>
# {{ __('Hello :name,', ['name' => $name]) }}

{!! \App\Support\MailText::literal($body) !!}
</x-mail::message>
