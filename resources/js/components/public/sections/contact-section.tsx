import { router, useForm } from '@inertiajs/react';
import { Mail, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { PublicActionLink } from '@/components/public/public-action-link';
import { ContactMap } from '@/components/public/sections/contact-map';
import { isSafeUrl } from '@/lib/public-html';
import { prefersReducedMotion } from '@/lib/public-motion';
import { usePublicPreview } from '@/lib/public-preview-context';
import { store as storeContact } from '@/routes/contact';
import type { ContactSectionData, SiteSettingsData } from '@/types/cms';

interface ContactSectionProps {
    sectionId: string;
    layout: 'flip_card_with_map' | 'split_card_and_map';
    data: ContactSectionData;
    siteSettings: SiteSettingsData;
}

interface FormFeedback {
    type: 'error' | 'info' | 'success';
    text: string;
}

export function ContactSection({
    sectionId,
    layout,
    data,
    siteSettings,
}: ContactSectionProps) {
    const { isPreview } = usePublicPreview();
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [feedback, setFeedback] = useState<FormFeedback | null>(null);
    const [clientErrors, setClientErrors] = useState<{
        name?: string;
        email?: string;
        message?: string;
    }>({});

    const form = useForm({
        name: '',
        email: '',
        message: '',
        contact_trap: '',
    });

    const openButtonRef = useRef<HTMLButtonElement>(null);
    const nameInputRef = useRef<HTMLInputElement>(null);
    const submittingRef = useRef(false);

    useEffect(() => {
        if (!isFormOpen) {
            return;
        }

        const focusDelay = prefersReducedMotion() ? 40 : 920;
        const focusTimer = window.setTimeout(() => {
            nameInputRef.current?.focus({ preventScroll: true });
        }, focusDelay);

        return () => {
            window.clearTimeout(focusTimer);
        };
    }, [isFormOpen]);

    useEffect(() => {
        const removeHttpException = router.on('httpException', (event) => {
            if (!submittingRef.current) {
                return;
            }

            if (event.detail.response.status === 429) {
                event.preventDefault();
                setFeedback({
                    type: 'error',
                    text: 'Too many inquiries were submitted recently. Please wait a minute before trying again.',
                });
            }
        });

        const removeNetworkError = router.on('networkError', () => {
            if (!submittingRef.current) {
                return;
            }

            setFeedback({
                type: 'error',
                text: 'Unable to send your message right now. Please check your connection and try again.',
            });
        });

        return () => {
            removeHttpException();
            removeNetworkError();
        };
    }, []);

    const openForm = () => {
        setFeedback(null);
        setClientErrors({});
        setIsFormOpen(true);
    };

    const closeForm = () => {
        setIsFormOpen(false);
        window.requestAnimationFrame(() => {
            openButtonRef.current?.focus({ preventScroll: true });
        });
    };

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (isPreview) {
            setFeedback({
                type: 'info',
                text: 'Preview mode: inquiry submission is disabled so no test records are created.',
            });

            return;
        }

        if (form.processing || submittingRef.current) {
            return;
        }

        setFeedback(null);

        const trimmedName = form.data.name.trim();
        const trimmedEmail = form.data.email.trim();
        const trimmedMessage = form.data.message.trim();

        const nextErrors: {
            name?: string;
            email?: string;
            message?: string;
        } = {};

        if (!trimmedName) {
            nextErrors.name = 'Please enter your name.';
        } else if (trimmedName.length > 100) {
            nextErrors.name = 'Name may not exceed 100 characters.';
        }

        if (
            !trimmedEmail ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail) ||
            trimmedEmail.length > 255
        ) {
            nextErrors.email = 'Please enter a valid email address.';
        }

        if (!trimmedMessage) {
            nextErrors.message = 'Please tell us about your project.';
        } else if (trimmedMessage.length > 5000) {
            nextErrors.message = 'Message may not exceed 5,000 characters.';
        }

        if (Object.keys(nextErrors).length > 0) {
            setClientErrors(nextErrors);
            setFeedback({
                type: 'error',
                text:
                    nextErrors.name ??
                    nextErrors.email ??
                    nextErrors.message ??
                    'Please check your details and try again.',
            });

            return;
        }

        setClientErrors({});
        form.clearErrors();
        submittingRef.current = true;

        form.post(storeContact.url(), {
            preserveScroll: true,
            preserveState: true,
            onSuccess: () => {
                form.reset();
                setClientErrors({});
                setFeedback({
                    type: 'success',
                    text: 'Thank you. Your inquiry has been received and our team will review it shortly.',
                });
            },
            onError: (errors) => {
                const firstServerError =
                    errors.form ??
                    errors.name ??
                    errors.email ??
                    errors.message ??
                    'Please review the highlighted fields and try again.';

                setFeedback({
                    type: 'error',
                    text: firstServerError,
                });
            },
            onFinish: () => {
                submittingRef.current = false;
            },
        });
    };

    const { contact } = siteSettings;
    const mailtoHref = contact.email ? `mailto:${contact.email}` : '';
    const nameError = clientErrors.name ?? form.errors.name;
    const emailError = clientErrors.email ?? form.errors.email;
    const messageError = clientErrors.message ?? form.errors.message;
    const serverFormError = (form.errors as Record<string, string | undefined>)
        .form;

    const feedbackClass =
        feedback?.type === 'error'
            ? 'nv-form-feedback is-error'
            : feedback?.type === 'success'
              ? 'nv-form-feedback is-success'
              : 'nv-form-feedback';

    return (
        <div
            className={
                layout === 'split_card_and_map' ? 'nv-contact-split' : undefined
            }
            data-section-id={sectionId}
        >
            <div
                className={
                    isFormOpen ? 'content-inner vis-con-form' : 'content-inner'
                }
            >
                <div className="content-front" aria-hidden={isFormOpen}>
                    <div className="cf-inner">
                        <div
                            className="contact-details-title fl-wrap reveal-up"
                            data-reveal-delay="0"
                        >
                            <h2>{data.front_title}</h2>
                        </div>

                        <div className="contact-details fl-wrap">
                            <ul>
                                {isSafeUrl(mailtoHref) ? (
                                    <li
                                        className="reveal-up"
                                        data-reveal-delay="80"
                                    >
                                        <span>01. Mail :</span>
                                        <a
                                            href={mailtoHref}
                                            tabIndex={isFormOpen ? -1 : 0}
                                        >
                                            {contact.email}
                                        </a>
                                    </li>
                                ) : null}

                                <li
                                    className="reveal-up"
                                    data-reveal-delay="160"
                                >
                                    <span>02. Studio :</span>
                                    <PublicActionLink
                                        href={contact.google_maps_url}
                                    >
                                        {contact.studio_address}
                                    </PublicActionLink>
                                </li>

                                <li
                                    className="reveal-up"
                                    data-reveal-delay="240"
                                >
                                    <span>03. {data.focus_label} :</span>
                                    <span>{data.focus_text}</span>
                                </li>
                            </ul>
                        </div>

                        <button
                            ref={openButtonRef}
                            type="button"
                            className="btn fl-btn color-bg show_contact-form"
                            tabIndex={isFormOpen ? -1 : 0}
                            onClick={openForm}
                        >
                            <span>{data.open_form_label}</span>
                        </button>
                    </div>

                    <button
                        type="button"
                        className="aside-show_cf show_contact-form"
                        tabIndex={isFormOpen ? -1 : 0}
                        onClick={openForm}
                        aria-label={data.open_form_label}
                    >
                        <Mail size={19} aria-hidden="true" />
                    </button>
                </div>

                <div className="content-back" aria-hidden={!isFormOpen}>
                    <div className="hidden-contact_form-wrap_inner">
                        <button
                            type="button"
                            className="close-contact_form cnt-anim"
                            tabIndex={isFormOpen ? 0 : -1}
                            onClick={closeForm}
                            aria-label="Close inquiry form"
                        >
                            <X size={18} aria-hidden="true" />
                        </button>

                        <div className="contact-details-title fl-wrap">
                            <h2>{data.form_title}</h2>
                        </div>

                        <div id="contact-form" className="fl-wrap">
                            <form
                                className="custom-form"
                                name="nusavera-project-form"
                                noValidate
                                onSubmit={handleSubmit}
                            >
                                <fieldset>
                                    <div
                                        className="nv-honeypot-field"
                                        aria-hidden="true"
                                    >
                                        <input
                                            type="text"
                                            name="contact_trap"
                                            id="nv-contact-trap"
                                            tabIndex={-1}
                                            autoComplete="new-password"
                                            value={form.data.contact_trap}
                                            onChange={(event) =>
                                                form.setData(
                                                    'contact_trap',
                                                    event.target.value,
                                                )
                                            }
                                        />
                                    </div>

                                    <div className="row">
                                        <div className="col-sm-6">
                                            <input
                                                ref={nameInputRef}
                                                type="text"
                                                name="name"
                                                id="nv-contact-name"
                                                aria-label="Your Name"
                                                aria-invalid={Boolean(
                                                    nameError,
                                                )}
                                                placeholder="Your Name *"
                                                maxLength={100}
                                                required
                                                tabIndex={isFormOpen ? 0 : -1}
                                                value={form.data.name}
                                                onChange={(event) => {
                                                    form.setData(
                                                        'name',
                                                        event.target.value,
                                                    );
                                                    setClientErrors((prev) => ({
                                                        ...prev,
                                                        name: undefined,
                                                    }));
                                                }}
                                            />
                                            {nameError ? (
                                                <p
                                                    className="nv-field-error"
                                                    data-test="contact-error-name"
                                                >
                                                    {nameError}
                                                </p>
                                            ) : null}
                                        </div>

                                        <div className="col-sm-6">
                                            <input
                                                type="email"
                                                name="email"
                                                id="nv-contact-email"
                                                aria-label="Email Address"
                                                aria-invalid={Boolean(
                                                    emailError,
                                                )}
                                                placeholder="Email Address *"
                                                maxLength={255}
                                                required
                                                tabIndex={isFormOpen ? 0 : -1}
                                                value={form.data.email}
                                                onChange={(event) => {
                                                    form.setData(
                                                        'email',
                                                        event.target.value,
                                                    );
                                                    setClientErrors((prev) => ({
                                                        ...prev,
                                                        email: undefined,
                                                    }));
                                                }}
                                            />
                                            {emailError ? (
                                                <p
                                                    className="nv-field-error"
                                                    data-test="contact-error-email"
                                                >
                                                    {emailError}
                                                </p>
                                            ) : null}
                                        </div>
                                    </div>

                                    <textarea
                                        name="message"
                                        id="nv-contact-message"
                                        aria-label="Tell us about your project"
                                        aria-invalid={Boolean(messageError)}
                                        placeholder="Tell us about your project:"
                                        className="cnt-anim"
                                        maxLength={5000}
                                        required
                                        tabIndex={isFormOpen ? 0 : -1}
                                        value={form.data.message}
                                        onChange={(event) => {
                                            form.setData(
                                                'message',
                                                event.target.value,
                                            );
                                            setClientErrors((prev) => ({
                                                ...prev,
                                                message: undefined,
                                            }));
                                        }}
                                    />
                                    {messageError ? (
                                        <p
                                            className="nv-field-error"
                                            data-test="contact-error-message"
                                        >
                                            {messageError}
                                        </p>
                                    ) : null}

                                    {feedback || serverFormError ? (
                                        <div
                                            role="status"
                                            aria-live="polite"
                                            data-test="contact-form-feedback"
                                            className={
                                                serverFormError && !feedback
                                                    ? 'nv-form-feedback is-error'
                                                    : feedbackClass
                                            }
                                        >
                                            {feedback?.text ?? serverFormError}
                                        </div>
                                    ) : null}

                                    <button
                                        className="btn fl-btn color-bg"
                                        type="submit"
                                        disabled={isPreview || form.processing}
                                        aria-disabled={
                                            isPreview || form.processing
                                        }
                                        aria-busy={form.processing}
                                        data-test="contact-submit-button"
                                        tabIndex={isFormOpen ? 0 : -1}
                                    >
                                        <span>
                                            {form.processing
                                                ? 'Sending...'
                                                : data.submit_label}
                                        </span>
                                    </button>

                                    {isPreview ? (
                                        <p
                                            className="gd-contact-note"
                                            data-test="contact-preview-disabled-note"
                                        >
                                            Preview mode: inquiry submission is
                                            disabled to prevent side effects.
                                        </p>
                                    ) : null}

                                    {data.form_note ? (
                                        <p className="gd-contact-note">
                                            {data.form_note}
                                        </p>
                                    ) : null}
                                </fieldset>
                            </form>
                        </div>
                    </div>
                </div>
            </div>

            <div className="map-container">
                <ContactMap mapConfig={siteSettings.map} />
            </div>
        </div>
    );
}
