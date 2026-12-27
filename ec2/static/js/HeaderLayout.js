(function () {
    const header = document.getElementById('main-header');

    function updateHeaderLayout() {
        if (!header) return;

        const isVertical = window.innerHeight > window.innerWidth;
        header.classList.toggle('vertical', isVertical);
    }

    // 최초 실행
    updateHeaderLayout();

    // 창 크기 변경 감지
    window.addEventListener('resize', updateHeaderLayout);
})();