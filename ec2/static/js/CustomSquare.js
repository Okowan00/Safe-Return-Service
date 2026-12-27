class CustomSquare {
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

    // 사각형 모양의 좌표를 생성하는 함수
    createSquarePath(center, halfSize) {
        // 위도/경도를 미터로 변환하는 대략적인 값
        const latToMeters = 111320; // 1도 = 약 111.32km
        const lngToMeters = 111320 * Math.cos(center.lat * Math.PI / 180);

        const latOffset = halfSize / latToMeters;
        const lngOffset = halfSize / lngToMeters;

        return [
            { lat: center.lat + latOffset, lng: center.lng - lngOffset }, // 왼쪽 위
            { lat: center.lat + latOffset, lng: center.lng + lngOffset }, // 오른쪽 위
            { lat: center.lat - latOffset, lng: center.lng + lngOffset }, // 오른쪽 아래
            { lat: center.lat - latOffset, lng: center.lng - lngOffset }  // 왼쪽 아래
        ];
    }

    init() {
        const squarePath = this.createSquarePath(this.position, this.size);

        this.polygon = new google.maps.Polygon({
            paths: squarePath,
            strokeColor: this.color,
            strokeOpacity: 0.8,
            strokeWeight: 2,
            fillColor: this.color,
            fillOpacity: 0.6,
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
            const squarePath = this.createSquarePath(position, this.size);
            this.polygon.setPaths(squarePath);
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
