<x-mail::message>
# {{ __('Hello :name,', ['name' => $senderName]) }}

{!! \App\Support\MailText::literal($reply) !!}
</x-mail::message>
