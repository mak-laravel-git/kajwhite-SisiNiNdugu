<x-mail::message>
# {{ __('Hello :name,', ['name' => $adminName]) }}

{{ __('A new message was sent through the website contact form.') }}

<x-mail::panel>
**{{ __('From') }}:** {!! \App\Support\MailText::literal($senderName) !!}  
**{{ __('Subject') }}:** {!! \App\Support\MailText::literal($messageSubject) !!}
</x-mail::panel>

<x-mail::button :url="$url">
{{ __('Read it in the admin portal') }}
</x-mail::button>
</x-mail::message>
