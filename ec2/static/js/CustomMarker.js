class CustomMarker {
    constructor(map, position, color, text) {
        this.map = map;
        this.color = color;
        this.text = text;
        this.marker = null;
        this.infoWindow = null;
        this.init(position);
    }

    async init(position) {
        const { AdvancedMarkerElement, PinElement } = await google.maps.importLibrary("marker");
        
        const pin = new PinElement({
            background: this.color,
            borderColor: this.getDarkerColor(this.color),
            glyphColor: "#FFFFFF"
        });

        this.marker = new AdvancedMarkerElement({
            map: this.map,
            position: position,
            content: pin.element,
            title: this.text
        });

        this.infoWindow = new google.maps.InfoWindow({
            content: this.text
        });

        this.marker.addListener("click", () => {
            this.infoWindow.open(this.map, this.marker);
        });
    }

    setPosition(position) {
        if (this.marker) {
            this.marker.position = position;
        }
    }

    remove() {
        if (this.marker) {
            this.marker.map = null;
        }
        if (this.infoWindow) {
            this.infoWindow.close();
        }
    }

    getDarkerColor(hex) {
        const r = parseInt(hex.slice(1, 3), 16);
        const g = parseInt(hex.slice(3, 5), 16);
        const b = parseInt(hex.slice(5, 7), 16);
        return `#${Math.floor(r * 0.7).toString(16).padStart(2, '0')}${Math.floor(g * 0.7).toString(16).padStart(2, '0')}${Math.floor(b * 0.7).toString(16).padStart(2, '0')}`;
    }
}
