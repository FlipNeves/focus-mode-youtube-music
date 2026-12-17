import React, { useEffect, useState } from 'react';
import { useI18n } from '../../hooks/useI18n';

const formatCurrentTime = (locale: string): string => {
    try {
        return new Intl.DateTimeFormat(locale, {
            hour: '2-digit',
            minute: '2-digit',
        }).format(new Date());
    } catch {
        const now = new Date();
        return `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
    }
};

interface FocusClockProps {
    visible: boolean;
}

const FocusClock: React.FC<FocusClockProps> = ({ visible }) => {
    const { locale } = useI18n();
    const [timeText, setTimeText] = useState(() => formatCurrentTime(locale));

    useEffect(() => {
        if (!visible) return;
        const update = () => setTimeText(formatCurrentTime(locale));
        const init = setTimeout(update, 0);
        const interval = setInterval(update, 15_000);
        return () => {
            clearTimeout(init);
            clearInterval(interval);
        };
    }, [visible, locale]);

    if (!visible) return null;

    return (
        <div className="focus-clock" aria-hidden="true">
            {timeText}
        </div>
    );
};

export default FocusClock;
