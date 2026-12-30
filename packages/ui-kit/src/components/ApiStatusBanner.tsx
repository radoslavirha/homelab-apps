import type React from 'react';
import { StatusBar } from './StatusBar.js';

/** The states the banner has a text for. An app that passes any other fails its type check. */
export type ApiStatusBannerStatus = 'ok' | 'degraded' | 'unreachable' | 'unauthenticated' | 'forbidden';

export interface ApiStatusBannerProps {
    readonly status: ApiStatusBannerStatus;
    /** Human name of the backend, e.g. "QR Manager API". Never a URL. */
    readonly serviceName: string;
}

/**
 * Surfaces a degraded backend once, at the top of the app, instead of leaving
 * every page to render its own raw fetch error.
 *
 * Deliberately says nothing about URLs, status codes or response bodies: this
 * text ends up on a screen someone may photograph, and on an unattended wall
 * display. Detail belongs in the console and in Loki.
 */
export const ApiStatusBanner = ({ status, serviceName }: ApiStatusBannerProps): React.JSX.Element | null => {
    if (status === 'ok') {
        return null;
    }

    const message = messageFor(status, serviceName);

    return <StatusBar status="error" message={message} />;
};

/**
 * One line per non-ok status.
 *
 * `unauthenticated` and `forbidden` are about the viewer, where the other two are
 * about the backend: nothing is broken, and waiting will not help. The first says
 * what to do instead. The second does not say to sign in again, which helps nobody
 * who lacks a permission.
 */
const messageFor = (status: Exclude<ApiStatusBannerStatus, 'ok'>, serviceName: string): string => {
    switch (status) {
        case 'unreachable':
            return `Cannot reach ${serviceName}.`;
        case 'unauthenticated':
            return `${serviceName} did not accept your session — sign in again.`;
        case 'forbidden':
            return `${serviceName} refused this — your account does not have the permission.`;
        case 'degraded':
            return `${serviceName} is having problems.`;
    }
};
