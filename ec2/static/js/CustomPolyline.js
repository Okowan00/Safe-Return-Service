class CustomPolyline {
    constructor(map, path, color, text) {
        this.map = map;
        this.path = path;
        this.color = color;
        this.text = text;
        this.polyline = null;
        this.infoWindow = null;
        this.init();
    }

    init() {
        this.polyline = new google.maps.Polyline({
            path: this.path,
            geodesic: true,
            strokeColor: this.color,
            strokeOpacity: 1.0,
            strokeWeight: 3,
            map: this.map
        });

        this.infoWindow = new google.maps.InfoWindow({
            content: this.text
        });

        this.polyline.addListener("click", (event) => {
            this.infoWindow.setPosition(event.latLng);
            this.infoWindow.open(this.map);
        });
    }

    setPath(path) {
        if (this.polyline) {
            this.polyline.setPath(path);
            this.path = path;
        }
    }

    remove() {
        if (this.polyline) {
            this.polyline.setMap(null);
        }
        if (this.infoWindow) {
            this.infoWindow.close();
        }
    }
}
