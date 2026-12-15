import { Mail, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { PublicActionLink } from '@/components/public/public-action-link';
import { ContactMap } from '@/components/public/sections/contact-map';
import { isSafeUrl } from '@/lib/public-html';
import { prefersReducedMotion } from '@/lib/public-motion';
import { usePublicPreview } from '@/lib/public-preview-context';
import type { ContactSectionData, SiteSettingsData } from '@/types/cms';

interface ContactSectionProps {
    sectionId: string;
    layout: 'flip_card_with_map' | 'split_card_and_map';
    data: ContactSectionData;
    siteSettings: SiteSettingsData;
}

interface FormFeedback {
    type: 'error' | 'info';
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
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [message, setMessage] = useState('');
    const [feedback, setFeedback] = useState<FormFeedback | null>(null);

    const openButtonRef = useRef<HTMLButtonElement>(null);
    const nameInputRef = useRef<HTMLInputElement>(null);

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

    const openForm = () => {
        setFeedback(null);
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

        const trimmedName = name.trim();
        const trimmedEmail = email.trim();
        const trimmedMessage = message.trim();

        if (!trimmedName) {
            setFeedback({
                type: 'error',
                text: 'Please enter your name.',
            });
            return;
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
            setFeedback({
                type: 'error',
                text: 'Please enter a valid email address.',
            });
            return;
        }

        if (trimmedMessage.length < 10) {
            setFeedback({
                type: 'error',
                text: 'Please provide a brief project description (at least 10 characters).',
            });
            return;
        }

        setFeedback({
            type: 'info',
            text:
                data.form_note ??
                `Inquiry form persistence is not yet connected in this frontend phase. Please reach us directly via ${siteSettings.contact.email}.`,
        });
    };

    const { contact } = siteSettings;
    const mailtoHref = contact.email ? `mailto:${contact.email}` : '';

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
                                    <div className="row">
                                        <div className="col-sm-6">
                                            <input
                                                ref={nameInputRef}
                                                type="text"
                                                name="name"
                                                id="nv-contact-name"
                                                aria-label="Your Name"
                                                placeholder="Your Name *"
                                                maxLength={100}
                                                required
                                                tabIndex={isFormOpen ? 0 : -1}
                                                value={name}
                                                onChange={(event) =>
                                                    setName(event.target.value)
                                                }
                                            />
                                        </div>

                                        <div className="col-sm-6">
                                            <input
                                                type="email"
                                                name="email"
                                                id="nv-contact-email"
                                                aria-label="Email Address"
                                                placeholder="Email Address *"
                                                maxLength={255}
                                                required
                                                tabIndex={isFormOpen ? 0 : -1}
                                                value={email}
                                                onChange={(event) =>
                                                    setEmail(event.target.value)
                                                }
                                            />
                                        </div>
                                    </div>

                                    <textarea
                                        name="message"
                                        id="nv-contact-message"
                                        aria-label="Tell us about your project"
                                        placeholder="Tell us about your project:"
                                        className="cnt-anim"
                                        required
                                        tabIndex={isFormOpen ? 0 : -1}
                                        value={message}
                                        onChange={(event) =>
                                            setMessage(event.target.value)
                                        }
                                    />

                                    {feedback ? (
                                        <div
                                            role="status"
                                            aria-live="polite"
                                            className={
                                                feedback.type === 'error'
                                                    ? 'nv-form-feedback is-error'
                                                    : 'nv-form-feedback'
                                            }
                                        >
                                            {feedback.text}
                                        </div>
                                    ) : null}

                                    <button
                                        className="btn fl-btn color-bg"
                                        type="submit"
                                        disabled={isPreview}
                                        aria-disabled={isPreview}
                                        data-test="contact-submit-button"
                                        tabIndex={isFormOpen ? 0 : -1}
                                    >
                                        <span>{data.submit_label}</span>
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

            {data.show_map ? <ContactMap mapConfig={siteSettings.map} /> : null}
        </div>
    );
}
