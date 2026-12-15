<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class PublishPageDraftRequest extends FormRequest
{
    public function authorize(): bool
    {
        $user = $this->user();

        return $user !== null && $user->hasVerifiedEmail();
    }

    /**
     * @return array<string, list<string>>
     */
    public function rules(): array
    {
        return [
            'concurrency_token' => ['required', 'string', 'max:128'],
            'lifecycle_token' => ['required', 'string', 'max:128'],
        ];
    }
}
