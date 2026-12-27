class CustomPoint {
    constructor(map, position, color, text, radius = 5) {
        this.map = map;
        this.position = position;
        this.color = color;
        this.text = text;
        this.radius = radius;
        this.circle = null;
        this.infoWindow = null;
        this.init();
    }

    init() {
        this.circle = new google.maps.Circle({
            strokeColor: this.color,
            strokeOpacity: 0.8,
            strokeWeight: 1,
            fillColor: this.color,
            fillOpacity: 0.8,
            map: this.map,
            center: this.position,
            radius: this.radius
        });

        this.infoWindow = new google.maps.InfoWindow({
            content: this.text,
            position: this.position
        });

        this.circle.addListener("click", () => {
            this.infoWindow.open(this.map);
        });
    }

    setPosition(position) {
        if (this.circle) {
            this.circle.setCenter(position);
            this.position = position;
            if (this.infoWindow) {
                this.infoWindow.setPosition(position);
            }
        }
    }

    remove() {
        if (this.circle) {
            this.circle.setMap(null);
        }
        if (this.infoWindow) {
            this.infoWindow.close();
        }
    }
}
