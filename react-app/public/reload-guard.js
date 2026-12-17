/**
 * Reload Guard (MAIN world, document_start)
 *
 * Registers a capture-phase beforeunload listener before YouTube Music's own
 * handler so that confirming our in-page reload modal can cleanly bypass the
 * browser's native "Reload site?" prompt.
 */
(function () {
    let bypassBeforeUnload = false;

    window.addEventListener(
        'beforeunload',
        function (event) {
            if (bypassBeforeUnload) {
                event.stopImmediatePropagation();
            }
        },
        true
    );

    window.addEventListener('message', function (event) {
        if (event.source !== window) return;
        if (event.data?.type !== 'YTM_BYPASS_BEFOREUNLOAD_AND_RELOAD') return;

        bypassBeforeUnload = true;
        try {
            window.onbeforeunload = null;
        } catch {
            // Ignore read-only handler
        }

        try {
            const moviePlayer = document.getElementById('movie_player');
            if (moviePlayer && typeof moviePlayer.pauseVideo === 'function') {
                moviePlayer.pauseVideo();
            }
            const video = document.querySelector('video');
            if (video && !video.paused) {
                video.pause();
            }
        } catch {
            // Best-effort pause before reload
        }

        window.location.reload();
    });
})();
