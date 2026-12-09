<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class UpdateMediaRequest extends FormRequest
{
    public function authorize(): bool
    {
        $user = $this->user();

        return $user !== null && $user->hasVerifiedEmail();
    }

    protected function prepareForValidation(): void
    {
        if (is_string($this->input('alt_text'))) {
            $this->merge([
                'alt_text' => trim($this->input('alt_text')),
            ]);
        }
    }

    /**
     * @return array<string, list<string>>
     */
    public function rules(): array
    {
        return [
            'alt_text' => ['required', 'string', 'max:255'],
        ];
    }
}
