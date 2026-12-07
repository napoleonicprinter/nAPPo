import React, { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Check, RefreshCw, Copy, Download, ExternalLink, ArrowLeft, MessageCircle } from 'lucide-react';
import { useAppContext, useBackHandler } from '../context/AppContext';
import './ShareModal.css';

let cachedLogoPromise = null;
const loadLogoImage = () => {
    if (!cachedLogoPromise) {
        cachedLogoPromise = new Promise((resolve) => {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => resolve(img);
            img.onerror = () => resolve(null);
            img.src = './assets/NT_logo.png';
        });
    }
    return cachedLogoPromise;
};

let cachedToCanvasPromise = null;
const getToCanvas = () => {
    if (!cachedToCanvasPromise) {
        cachedToCanvasPromise = import('html-to-image').then((mod) => mod.toCanvas);
    }
    return cachedToCanvasPromise;
};

export const PATREON_URL = 'https://www.patreon.com/cw/nAPPoTrails';
export const GOOGLE_PLAY_URL = 'https://play.google.com/store/apps/details?id=com.nappo.trails.app.free';

const INVITE_PRESETS = {
    play: {
        heading: 'Invite via Google Play',
        title: 'nAPPo Trails — Napoleonic Historical Map',
        text: 'Join me on nAPPo Trails! Explore over 1,350 Napoleonic battlefields, monuments, and historic sites across Europe:',
        url: GOOGLE_PLAY_URL,
    },
    patreon: {
        heading: 'Invite via Patreon',
        title: 'Support nAPPo Trails on Patreon',
        text: 'Join nAPPo Trails on Patreon for interactive Napoleonic battle maps, unit Service Sheets, and exclusive historical content:',
        url: PATREON_URL,
    },
};

/* Crisp brand squircle icons matching native mobile share sheet aesthetic */
const QuickShareIcon = () => (
    <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9" strokeOpacity="0.95" />
        <path d="M8 9.5h8l-2.3-2.3" />
        <path d="M16 14.5H8l2.3 2.3" />
    </svg>
);

const WhatsAppIcon = () => (
    <svg viewBox="0 0 32 32" width="30" height="30" fill="#ffffff">
        <path d="M16.01 4.5C9.68 4.5 4.54 9.63 4.54 15.96c0 2.02.53 3.99 1.53 5.73L4.45 27.5l5.97-1.57a11.43 11.43 0 0 0 5.59 1.44h.01c6.32 0 11.46-5.13 11.46-11.46 0-3.06-1.19-5.94-3.36-8.1a11.38 11.38 0 0 0-8.11-3.31zm0 20.93h-.01a9.48 9.48 0 0 1-4.84-1.33l-.35-.21-3.54.93.95-3.45-.23-.36a9.48 9.48 0 0 1-1.46-5.05c0-5.24 4.26-9.5 9.5-9.5 2.54 0 4.92.99 6.71 2.78a9.43 9.43 0 0 1 2.78 6.72c0 5.24-4.27 9.47-9.51 9.47zm5.21-7.11c-.29-.14-1.69-.83-1.95-.93-.26-.1-.45-.14-.64.14-.19.29-.74.93-.9 1.12-.17.19-.33.21-.62.07-.29-.14-1.2-.44-2.29-1.41-.85-.75-1.42-1.68-1.59-1.97-.17-.29-.02-.44.12-.58.13-.13.29-.33.43-.5.14-.17.19-.29.29-.48.1-.19.05-.36-.02-.5-.07-.14-.64-1.55-.88-2.12-.23-.56-.47-.48-.64-.49h-.55c-.19 0-.5.07-.76.36-.26.29-1 .98-1 2.38s1.02 2.76 1.17 2.95c.14.19 2.01 3.07 4.88 4.31.68.29 1.21.47 1.63.6.68.22 1.31.19 1.8.11.55-.08 1.69-.69 1.93-1.36.24-.67.24-1.24.17-1.36-.07-.12-.26-.19-.55-.33z" />
    </svg>
);

const EmailIcon = () => (
    <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="5" width="18" height="14" rx="2.5" />
        <path d="M3.5 6.5L12 13l8.5-6.5" />
    </svg>
);

const FacebookIcon = () => (
    <svg viewBox="0 0 24 24" width="30" height="30" fill="#ffffff">
        <path d="M13.8 21v-7.7h2.6l.4-3h-3V8.4c0-.87.24-1.46 1.49-1.46h1.6V4.25c-.28-.04-1.23-.12-2.34-.12-2.32 0-3.9 1.41-3.9 4.01v2.16H8v3h2.65V21h3.15z" />
    </svg>
);

const InstagramIcon = () => (
    <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4.2" />
        <circle cx="17.4" cy="6.6" r="1" fill="#ffffff" stroke="none" />
    </svg>
);

const XIcon = () => (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="#ffffff">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
);

const GooglePlayBadgeIcon = () => (
    <svg viewBox="0 0 24 24" width="18" height="18">
        <path fill="#00D2FF" d="M3.6 2.4c-.3.3-.5.8-.5 1.4v16.4c0 .6.2 1.1.5 1.4l.1.1 9.2-9.2v-.2L3.7 2.3l-.1.1z" />
        <path fill="#00F076" d="M16 15.6l-3.1-3.1v-.2l3.1-3.1.1.1 3.7 2.1c1.1.6 1.1 1.6 0 2.2l-3.7 2.1-.1-.1z" />
        <path fill="#FF3A44" d="M16.1 15.5L12.9 12.3 3.6 21.6c.4.4 1 .4 1.7.1l10.8-6.2z" />
        <path fill="#FFC900" d="M16.1 9.1L5.3 2.9c-.7-.4-1.3-.3-1.7.1l9.3 9.3 3.2-3.2z" />
    </svg>
);

const PatreonBadgeIcon = () => (
    <svg viewBox="0 0 24 24" width="17" height="17" fill="#FF424D">
        <circle cx="14.5" cy="9.5" r="6" />
        <rect x="3.5" y="3.5" width="3.4" height="17" rx="1" />
    </svg>
);

const triggerProtocolLink = (href) => {
    const link = document.createElement('a');
    link.href = href;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
};

const ShareModal = ({ onClose }) => {
    const { getPortalContainer } = useAppContext();
    const [shareMode, setShareMode] = useState('screen'); // 'screen' | 'play' | 'patreon'
    const [statusMsg, setStatusMsg] = useState('');
    const [isError, setIsError] = useState(false);
    const [linkCopied, setLinkCopied] = useState(false);

    const [capturing, setCapturing] = useState(true);
    const [screenshotUrl, setScreenshotUrl] = useState(null);
    const [screenshotBlob, setScreenshotBlob] = useState(null);
    const mountedRef = useRef(true);

    useBackHandler('shareModal', true, onClose, 30);

    useEffect(() => {
        mountedRef.current = true;
        return () => {
            mountedRef.current = false;
        };
    }, []);

    const showNotice = (msg, error = false) => {
        setStatusMsg(msg);
        setIsError(error);
        setTimeout(() => {
            if (mountedRef.current) setStatusMsg('');
        }, 3400);
    };

    const captureScreenshot = useCallback(async () => {
        setCapturing(true);
        setStatusMsg('');
        setIsError(false);
        try {
            const target = document.querySelector('.main-content') || document.querySelector('.leaflet-container') || document.body;
            const [toCanvasFn, logoImg] = await Promise.all([
                getToCanvas(),
                loadLogoImage(),
            ]);
            if (!mountedRef.current) return;

            const rawCanvas = await toCanvasFn(target, {
                cacheBust: false,
                skipFonts: true,
                pixelRatio: 1,
                filter: (node) => {
                    if (node?.classList) {
                        if (node.classList.contains('share-modal-backdrop')) return false;
                        if (node.classList.contains('leaflet-control-container')) return false;
                    }
                    if (node?.style && node.style.display === 'none') return false;
                    return true;
                },
            });
            if (!mountedRef.current) return;

            // Composite a clean branded footer + upper-left logo onto the captured screenshot
            const footerHeight = Math.max(44, Math.round(rawCanvas.height * 0.075));
            const outCanvas = document.createElement('canvas');
            outCanvas.width = rawCanvas.width;
            outCanvas.height = rawCanvas.height + footerHeight;
            const ctx = outCanvas.getContext('2d');

            ctx.fillStyle = '#0f172a';
            ctx.fillRect(0, 0, outCanvas.width, outCanvas.height);
            ctx.drawImage(rawCanvas, 0, 0);

            // Draw nAPPo Trails logo in the upper-left corner (2x size)
            if (logoImg && logoImg.naturalWidth > 0 && logoImg.naturalHeight > 0) {
                const maxLogoHeight = Math.max(108, Math.min(240, Math.round(rawCanvas.height * 0.24)));
                const scale = maxLogoHeight / logoImg.naturalHeight;
                const drawW = Math.round(logoImg.naturalWidth * scale);
                const drawH = Math.round(logoImg.naturalHeight * scale);
                const margin = Math.max(14, Math.round(rawCanvas.width * 0.02));
                const logoX = margin;
                const logoY = margin;

                ctx.save();
                ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
                ctx.shadowBlur = 10;
                ctx.shadowOffsetX = 0;
                ctx.shadowOffsetY = 2;
                ctx.drawImage(logoImg, logoX, logoY, drawW, drawH);
                ctx.restore();
            }

            // Branded bottom bar
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(0, rawCanvas.height, outCanvas.width, footerHeight);
            ctx.strokeStyle = 'rgba(201, 162, 39, 0.7)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(0, rawCanvas.height + 1);
            ctx.lineTo(outCanvas.width, rawCanvas.height + 1);
            ctx.stroke();

            const fontSize = Math.max(13, Math.round(footerHeight * 0.36));
            ctx.fillStyle = '#f8fafc';
            ctx.font = `700 ${fontSize}px system-ui, -apple-system, sans-serif`;
            ctx.textBaseline = 'middle';
            const textY = rawCanvas.height + footerHeight / 2;
            ctx.fillText('nAPPo Trails', 16, textY);

            ctx.fillStyle = '#cbd5e1';
            ctx.font = `500 ${Math.max(11, Math.round(fontSize * 0.82))}px system-ui, -apple-system, sans-serif`;
            ctx.textAlign = 'right';
            ctx.fillText('patreon.com/cw/nAPPoTrails  •  Google Play: nAPPo Trails', outCanvas.width - 16, textY);

            const blob = await new Promise((resolve) => outCanvas.toBlob(resolve, 'image/png', 0.92));
            if (!mountedRef.current) return;
            if (!blob) throw new Error('Could not generate PNG');

            setScreenshotBlob(blob);
            setScreenshotUrl((prev) => {
                if (prev) URL.revokeObjectURL(prev);
                return URL.createObjectURL(blob);
            });
        } catch (err) {
            console.error('Screenshot capture failed:', err);
            if (mountedRef.current) {
                showNotice('Could not capture map tiles. Try again or switch map style.', true);
            }
        } finally {
            if (mountedRef.current) setCapturing(false);
        }
    }, []);

    useEffect(() => {
        // Let the share sheet paint immediately before running DOM-to-canvas capture
        let raf1 = 0;
        let raf2 = 0;
        let timer = 0;
        raf1 = requestAnimationFrame(() => {
            raf2 = requestAnimationFrame(() => {
                timer = window.setTimeout(() => {
                    captureScreenshot();
                }, 20);
            });
        });
        return () => {
            cancelAnimationFrame(raf1);
            cancelAnimationFrame(raf2);
            clearTimeout(timer);
        };
    }, [captureScreenshot]);

    useEffect(() => {
        return () => {
            if (screenshotUrl) URL.revokeObjectURL(screenshotUrl);
        };
    }, [screenshotUrl]);

    const shareCaption = `Check out this view on nAPPo Trails!\nGoogle Play: ${GOOGLE_PLAY_URL}\nPatreon: ${PATREON_URL}`;
    const activeInvite = shareMode !== 'screen' ? INVITE_PRESETS[shareMode] : null;

    const copyBlobToClipboard = async () => {
        if (!screenshotBlob) return false;
        try {
            if (navigator.clipboard && window.ClipboardItem) {
                await navigator.clipboard.write([new window.ClipboardItem({ 'image/png': screenshotBlob })]);
                return true;
            }
        } catch {
            // Clipboard image write not supported in this browser context
        }
        return false;
    };

    const tryNativeFileShare = async () => {
        if (!screenshotBlob) return false;
        const file = new File([screenshotBlob], 'nappo-trails-screenshot.png', { type: 'image/png' });
        if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
            try {
                await navigator.share({
                    title: 'nAPPo Trails',
                    text: shareCaption,
                    files: [file],
                });
                return true;
            } catch (err) {
                if (err?.name === 'AbortError') return true;
            }
        }
        return false;
    };

    const handleDownloadScreenshot = () => {
        if (!screenshotUrl) return;
        const link = document.createElement('a');
        link.href = screenshotUrl;
        link.download = `nappo-trails-${new Date().toISOString().slice(0, 10)}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        showNotice('Screenshot saved as PNG!');
    };

    const handleCopyScreenshot = async () => {
        if (!screenshotBlob) return;
        const ok = await copyBlobToClipboard();
        if (ok) {
            showNotice('Screenshot copied! Paste (Ctrl+V) anywhere.');
        } else {
            handleDownloadScreenshot();
        }
    };

    const handleQuickShareScreen = async () => {
        if (!screenshotBlob) return;
        const shared = await tryNativeFileShare();
        if (!shared) {
            const copied = await copyBlobToClipboard();
            if (copied) {
                showNotice('Screenshot copied to clipboard! Paste (Ctrl+V) to share.');
            } else {
                handleDownloadScreenshot();
            }
        }
    };

    const handleScreenAppShare = async (app) => {
        if (!screenshotBlob) return;

        // On mobile devices that support Web Share with files, native share attaches the PNG directly
        const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
        if (isMobile) {
            const shared = await tryNativeFileShare();
            if (shared) return;
        }

        const copied = await copyBlobToClipboard();
        const pasteHint = copied
            ? 'Screenshot copied — press Ctrl+V to paste it!'
            : 'Download PNG to attach your screenshot.';

        if (!copied) {
            handleDownloadScreenshot();
        }

        const open = (url) => window.open(url, '_blank', 'noopener,noreferrer');

        switch (app) {
            case 'whatsapp':
                showNotice(`Opening WhatsApp. ${pasteHint}`);
                open(`https://wa.me/?text=${encodeURIComponent(shareCaption)}`);
                break;
            case 'email': {
                showNotice(`Opening your email app. ${pasteHint}`);
                const subject = encodeURIComponent('Check out nAPPo Trails!');
                const body = encodeURIComponent(shareCaption);
                triggerProtocolLink(`mailto:?subject=${subject}&body=${body}`);
                break;
            }
            case 'facebook':
                showNotice(`Opening Facebook. ${pasteHint}`);
                open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(GOOGLE_PLAY_URL)}`);
                break;
            case 'instagram':
                showNotice(`Opening Instagram. ${pasteHint}`);
                open('https://www.instagram.com/');
                break;
            case 'x':
                showNotice(`Opening X. ${pasteHint}`);
                open(`https://twitter.com/intent/tweet?text=${encodeURIComponent('Check out this view on nAPPo Trails!')}&url=${encodeURIComponent(GOOGLE_PLAY_URL)}`);
                break;
            default:
                break;
        }
    };

    const handleCopyInviteLink = async () => {
        if (!activeInvite) return;
        try {
            await navigator.clipboard.writeText(activeInvite.url);
            setLinkCopied(true);
            showNotice('Invite link copied to clipboard!');
            setTimeout(() => setLinkCopied(false), 2000);
        } catch {
            showNotice('Could not copy link automatically.', true);
        }
    };

    const handleInviteChannel = async (channel) => {
        if (!activeInvite) return;
        const open = (url) => window.open(url, '_blank', 'noopener,noreferrer');
        const fullText = `${activeInvite.text} ${activeInvite.url}`;

        switch (channel) {
            case 'quickshare':
                if (navigator.share) {
                    try {
                        await navigator.share({
                            title: activeInvite.title,
                            text: activeInvite.text,
                            url: activeInvite.url,
                        });
                        return;
                    } catch (err) {
                        if (err?.name === 'AbortError') return;
                    }
                }
                handleCopyInviteLink();
                break;
            case 'whatsapp':
                open(`https://wa.me/?text=${encodeURIComponent(fullText)}`);
                break;
            case 'email': {
                const subject = encodeURIComponent(activeInvite.title);
                const body = encodeURIComponent(`${activeInvite.text}\n\n${activeInvite.url}`);
                showNotice('Opening your preferred email app...');
                triggerProtocolLink(`mailto:?subject=${subject}&body=${body}`);
                break;
            }
            case 'facebook':
                open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(activeInvite.url)}`);
                break;
            case 'x':
                open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(activeInvite.text)}&url=${encodeURIComponent(activeInvite.url)}`);
                break;
            case 'sms':
                triggerProtocolLink(`sms:?&body=${encodeURIComponent(fullText)}`);
                break;
            case 'copy':
                handleCopyInviteLink();
                break;
            case 'open':
                open(activeInvite.url);
                break;
            default:
                break;
        }
    };

    const selectInviteMode = (mode) => {
        setStatusMsg('');
        setLinkCopied(false);
        setShareMode((prev) => (prev === mode ? 'screen' : mode));
    };

    const screenDisabled = capturing || !screenshotBlob;

    return createPortal(
        <div className="share-modal-backdrop animate-fade-in" onClick={onClose}>
            <div className="share-sheet-card" onClick={(e) => e.stopPropagation()}>
                <div className="share-sheet-header-row">
                    {shareMode !== 'screen' && (
                        <button
                            type="button"
                            className="share-back-btn"
                            onClick={() => { setShareMode('screen'); setStatusMsg(''); }}
                            aria-label="Back to Share screen"
                            title="Back to Share screen"
                        >
                            <ArrowLeft size={17} />
                        </button>
                    )}
                    <h3 className="share-sheet-title">
                        {activeInvite ? activeInvite.heading : 'Share screen'}
                    </h3>
                </div>

                {shareMode === 'screen' ? (
                    <>
                        {/* Compact captured screen preview */}
                        <div className="share-sheet-preview">
                            {capturing ? (
                                <span className="share-sheet-capturing">Capturing screen...</span>
                            ) : screenshotUrl ? (
                                <>
                                    <img
                                        src={screenshotUrl}
                                        alt="Captured nAPPo Trails screen"
                                        className="share-sheet-preview-img"
                                    />
                                    <button
                                        type="button"
                                        className="share-sheet-retake"
                                        onClick={captureScreenshot}
                                        title="Retake screenshot"
                                        aria-label="Retake screenshot"
                                    >
                                        <RefreshCw size={13} />
                                    </button>
                                </>
                            ) : (
                                <button type="button" className="share-sheet-retry-btn" onClick={captureScreenshot}>
                                    Tap to capture screen
                                </button>
                            )}
                        </div>

                        {/* 4x2 Native-style app icon grid for screen sharing */}
                        <div className="share-app-grid">
                            <button type="button" className="share-app-item" onClick={handleQuickShareScreen} disabled={screenDisabled}>
                                <span className="share-app-icon icon-quickshare">
                                    <QuickShareIcon />
                                </span>
                                <span className="share-app-label">Quick Share</span>
                            </button>

                            <button type="button" className="share-app-item" onClick={() => handleScreenAppShare('whatsapp')} disabled={screenDisabled}>
                                <span className="share-app-icon icon-whatsapp">
                                    <WhatsAppIcon />
                                </span>
                                <span className="share-app-label">WhatsApp</span>
                            </button>

                            <button type="button" className="share-app-item" onClick={() => handleScreenAppShare('email')} disabled={screenDisabled}>
                                <span className="share-app-icon icon-email">
                                    <EmailIcon />
                                </span>
                                <span className="share-app-label">Email</span>
                            </button>

                            <button type="button" className="share-app-item" onClick={() => handleScreenAppShare('facebook')} disabled={screenDisabled}>
                                <span className="share-app-icon icon-facebook">
                                    <FacebookIcon />
                                </span>
                                <span className="share-app-label">Facebook</span>
                            </button>

                            <button type="button" className="share-app-item" onClick={() => handleScreenAppShare('instagram')} disabled={screenDisabled}>
                                <span className="share-app-icon icon-instagram">
                                    <InstagramIcon />
                                </span>
                                <span className="share-app-label">Instagram</span>
                            </button>

                            <button type="button" className="share-app-item" onClick={() => handleScreenAppShare('x')} disabled={screenDisabled}>
                                <span className="share-app-icon icon-x">
                                    <XIcon />
                                </span>
                                <span className="share-app-label">X</span>
                            </button>

                            <button type="button" className="share-app-item" onClick={handleCopyScreenshot} disabled={screenDisabled}>
                                <span className="share-app-icon icon-copy">
                                    <Copy size={24} color="#ffffff" strokeWidth={2.2} />
                                </span>
                                <span className="share-app-label">Copy image</span>
                            </button>

                            <button type="button" className="share-app-item" onClick={handleDownloadScreenshot} disabled={screenDisabled}>
                                <span className="share-app-icon icon-save">
                                    <Download size={24} color="#ffffff" strokeWidth={2.2} />
                                </span>
                                <span className="share-app-label">Save PNG</span>
                            </button>
                        </div>
                    </>
                ) : (
                    <>
                        {/* Compact link preview card for Google Play / Patreon invite */}
                        <div className="share-invite-preview">
                            <p className="share-invite-preview-text">{activeInvite.text}</p>
                            <div className="share-invite-preview-url">{activeInvite.url}</div>
                        </div>

                        {/* 4x2 Native-style app icon grid for link invite sharing (with preferred Email) */}
                        <div className="share-app-grid">
                            <button type="button" className="share-app-item" onClick={() => handleInviteChannel('quickshare')}>
                                <span className="share-app-icon icon-quickshare">
                                    <QuickShareIcon />
                                </span>
                                <span className="share-app-label">Quick Share</span>
                            </button>

                            <button type="button" className="share-app-item" onClick={() => handleInviteChannel('whatsapp')}>
                                <span className="share-app-icon icon-whatsapp">
                                    <WhatsAppIcon />
                                </span>
                                <span className="share-app-label">WhatsApp</span>
                            </button>

                            <button type="button" className="share-app-item" onClick={() => handleInviteChannel('email')}>
                                <span className="share-app-icon icon-email">
                                    <EmailIcon />
                                </span>
                                <span className="share-app-label">Email</span>
                            </button>

                            <button type="button" className="share-app-item" onClick={() => handleInviteChannel('facebook')}>
                                <span className="share-app-icon icon-facebook">
                                    <FacebookIcon />
                                </span>
                                <span className="share-app-label">Facebook</span>
                            </button>

                            <button type="button" className="share-app-item" onClick={() => handleInviteChannel('x')}>
                                <span className="share-app-icon icon-x">
                                    <XIcon />
                                </span>
                                <span className="share-app-label">X</span>
                            </button>

                            <button type="button" className="share-app-item" onClick={() => handleInviteChannel('sms')}>
                                <span className="share-app-icon icon-sms">
                                    <MessageCircle size={25} color="#ffffff" strokeWidth={2.2} />
                                </span>
                                <span className="share-app-label">Messages</span>
                            </button>

                            <button type="button" className="share-app-item" onClick={() => handleInviteChannel('copy')}>
                                <span className="share-app-icon icon-copy">
                                    {linkCopied
                                        ? <Check size={24} color="#ffffff" strokeWidth={2.5} />
                                        : <Copy size={24} color="#ffffff" strokeWidth={2.2} />}
                                </span>
                                <span className="share-app-label">{linkCopied ? 'Copied!' : 'Copy link'}</span>
                            </button>

                            <button type="button" className="share-app-item" onClick={() => handleInviteChannel('open')}>
                                <span className="share-app-icon icon-save">
                                    <ExternalLink size={24} color="#ffffff" strokeWidth={2.2} />
                                </span>
                                <span className="share-app-label">Open</span>
                            </button>
                        </div>
                    </>
                )}

                {statusMsg && (
                    <div className={`share-sheet-status ${isError ? 'error' : ''}`}>{statusMsg}</div>
                )}

                {/* Bottom invite section */}
                <div className="share-invite-section">
                    <span className="share-invite-heading">Invite to join at</span>
                    <div className="share-invite-buttons">
                        <button
                            type="button"
                            className={`share-invite-pill ${shareMode === 'play' ? 'active' : ''}`}
                            onClick={() => selectInviteMode('play')}
                        >
                            <GooglePlayBadgeIcon />
                            <span>Google Play</span>
                        </button>

                        <button
                            type="button"
                            className={`share-invite-pill patreon ${shareMode === 'patreon' ? 'active' : ''}`}
                            onClick={() => selectInviteMode('patreon')}
                        >
                            <PatreonBadgeIcon />
                            <span>Patreon</span>
                        </button>
                    </div>
                </div>

                {/* Cancel pill button matching reference */}
                <button type="button" className="share-cancel-pill" onClick={onClose}>
                    Cancel
                </button>
            </div>
        </div>,
        getPortalContainer()
    );
};

export default ShareModal;
