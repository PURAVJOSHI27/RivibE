const ui = {
    formatTime(seconds) {
        if (isNaN(seconds)) return "0:00";
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
    },

    renderSongs(songs, container, onPlay, append = false, startNum = 1) {
        if (!songs || songs.length === 0) return;

        if (!append) {
            const title = container.querySelector('.section-title');
            container.innerHTML = '';
            if (title) container.appendChild(title);
        }

        songs.forEach((song, index) => {
            const num = startNum + index;
            const row = document.createElement('div');
            row.className = 'track-row';
            row.innerHTML = `
                <span class="row-num">${num.toString().padStart(2, '0')}</span>
                <div class="album-art" style="background-image: url('${song.image}')"></div>
                <div class="row-info">
                    <span class="title">${song.title.toUpperCase()}</span>
                    <span class="album">${(song.album || song.subtitle || '').toUpperCase()}</span>
                </div>
                <span class="duration">${song.duration ? this.formatTime(song.duration) : ''}</span>
            `;

            row.addEventListener('click', () => onPlay(song, num, index));
            container.appendChild(row);
        });
    }
};

export default ui;
