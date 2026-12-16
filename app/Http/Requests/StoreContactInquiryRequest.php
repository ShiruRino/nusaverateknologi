<?php

namespace App\Http\Requests;

use Closure;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class StoreContactInquiryRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $name = $this->input('name');
        $email = $this->input('email');
        $message = $this->input('message');

        $this->merge([
            'name' => is_string($name)
                ? trim((string) preg_replace("/[\r\n]+/u", ' ', $name))
                : $name,
            'email' => is_string($email) ? trim($email) : $email,
            'message' => is_string($message)
                ? trim(str_replace(["\r\n", "\r"], "\n", $message))
                : $message,
        ]);
    }

    /**
     * @return array<string, list<mixed>>
     */
    public function rules(): array
    {
        $nonWhitespace = static function (
            string $attribute,
            mixed $value,
            Closure $fail,
        ): void {
            if (! is_string($value) || preg_match('/\S/u', $value) !== 1) {
                $fail(
                    __('The :attribute field must contain non-whitespace text.', [
                        'attribute' => $attribute,
                    ]),
                );
            }
        };

        return [
            'name' => ['required', 'string', 'max:100', $nonWhitespace],
            'email' => ['required', 'string', 'email', 'max:255'],
            'message' => ['required', 'string', 'max:5000', $nonWhitespace],
            'contact_trap' => ['nullable', 'string', 'max:255'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            $trap = $this->input('contact_trap');

            if (is_string($trap) && trim($trap) !== '') {
                $validator
                    ->errors()
                    ->add(
                        'form',
                        __(
                            'Unable to submit your inquiry. Please check your details and try again.',
                        ),
                    );
            }
        });
    }
}
