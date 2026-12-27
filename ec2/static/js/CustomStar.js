class CustomStar {
    constructor(map, position, color, text, size = 10) {
        this.map = map;
        this.position = position;
        this.color = color;
        this.text = text;
        this.size = size;
        this.polygon = null;
        this.infoWindow = null;
        this.init();
    }

    // 별 모양의 좌표를 생성하는 함수
    createStarPath(center, outerRadius, innerRadius) {
        const points = [];
        const numPoints = 5; // 5개의 꼭지점을 가진 별
        const angleStep = (2 * Math.PI) / (numPoints * 2);
        
        // 위도/경도를 미터로 변환하는 대략적인 값
        const latToMeters = 111320; // 1도 = 약 111.32km
        const lngToMeters = 111320 * Math.cos(center.lat * Math.PI / 180);

        for (let i = 0; i < numPoints * 2; i++) {
            const angle = i * angleStep - Math.PI / 2; // -90도부터 시작 (위쪽 꼭지점)
            const radius = i % 2 === 0 ? outerRadius : innerRadius;
            
            const latOffset = (radius * Math.sin(angle)) / latToMeters;
            const lngOffset = (radius * Math.cos(angle)) / lngToMeters;
            
            points.push({
                lat: center.lat + latOffset,
                lng: center.lng + lngOffset
            });
        }
        
        return points;
    }

    init() {
        const starPath = this.createStarPath(
            this.position,
            this.size,        // 외부 반경
            this.size * 0.4   // 내부 반경 (외부의 40%)
        );

        this.polygon = new google.maps.Polygon({
            paths: starPath,
            strokeColor: this.color,
            strokeOpacity: 0.8,
            strokeWeight: 2,
            fillColor: this.color,
            fillOpacity: 0.7,
            map: this.map
        });

        this.infoWindow = new google.maps.InfoWindow({
            content: this.text,
            position: this.position
        });

        this.polygon.addListener("click", () => {
            this.infoWindow.open(this.map);
        });
    }

    setPosition(position) {
        if (this.polygon) {
            this.position = position;
            const starPath = this.createStarPath(
                position,
                this.size,
                this.size * 0.4
            );
            this.polygon.setPaths(starPath);
            if (this.infoWindow) {
                this.infoWindow.setPosition(position);
            }
        }
    }

    remove() {
        if (this.polygon) {
            this.polygon.setMap(null);
        }
        if (this.infoWindow) {
            this.infoWindow.close();
        }
    }
}
