"""Single source of truth for every part. build.py merges this with measured geometry into src/data/PART_REGISTRY.json."""

SOURCES = {
    "xray": "iFixit / Creative Electron X-ray", "ifixit": "iFixit teardown 131607", "ti": "TechInsights SM-G988B/DS board photos",
    "gsma-td": "GSMArena teardown report", "samsung-hm1": "Samsung Newsroom, ISOCELL Bright HM1", "gsma": "GSMArena device page",
    "wikichip": "WikiChip Exynos 990", "none": "No public source: shape follows general practice",
}

# group: (parent module, L1/L2/L3 stand-off along Z in mm, window inside level 1)
GROUPS = {
    "back": ("back-assembly", (170, 250, 330), (0, .2)), "screws": ("fasteners", (155, 226, 300), (.1, .3)),
    "coil": ("wireless-assembly", (135, 205, 268), (.18, .36)), "ant": ("antenna-speaker-assembly", (112, 175, 225), (.28, .48)),
    "flex": ("flex-assembly", (92, 150, 172), (.38, .56)), "cam": ("camera-assembly", (72, 122, 124), (.48, .66)),
    "main": ("logic-assembly", (45, 70, 72), (.58, .76)), "sub": ("lower-assembly", (38, 46, 46), (.64, .8)),
    "batt": ("battery-assembly", (22, 24, 24), (.74, .9)), "frame": ("chassis", (0, 0, 0), (0, 1)), "display": ("display-module", (-45, -58, -64), (.84, 1)),
}

# id | name | system | group | level | status | source | material | function | engineering note
ROWS = """
back-glass|Rear glass|enclosure|back|1|confirmed|ifixit|Gorilla Glass 6, 0.6 mm (modelled)|Closes the phone and lets magnetic and radio fields through, which metal would block.|Every repair starts here: the panel is glued all the way round and has to be softened with heat.
back-adhesive|Rear glass adhesive|enclosure|back|2|approximated|ifixit|Pressure-sensitive foam tape|Bonds the glass to the chassis and carries most of the IP68 water seal.|Once lifted, the tape cannot be reused.
back-logo|Rear wordmark|enclosure|back|3|confirmed|ifixit|Vacuum-metallised print|Brand mark applied to the glass.|Sits low on the panel, away from the camera island.
camera-island-ring|Camera island frame|enclosure|back|2|confirmed|ifixit|Polished aluminium|Raises the camera glass above the body and takes the impact when the phone lies on its back.|About 33 by 47 mm. The bump exists because the 108 MP module needs more depth than the 8.8 mm body offers.
island-gasket|Camera island seal|enclosure|back|3|approximated|none|Elastomer foam|Stops dust and water at the camera opening.|
camera-glass|Camera cover glass|camera|back|2|confirmed|ifixit|Tinted glass, 0.65 mm (modelled)|One flat pane protects every rear camera except the periscope, which gets its own window.|
periscope-window|Periscope window|camera|back|2|confirmed|ifixit|Glass in a metal bezel|Rectangular entrance for the folded telephoto lens.|The rectangle is the visible giveaway of a prism: a normal lens would need a round hole.
space-zoom-mark|Space Zoom 100X mark|enclosure|back|3|confirmed|ifixit|Printed mark|Names the maximum combined optical and digital zoom.|
camera-lens-rings|Lens trims|camera|back|3|approximated|ifixit|Anodised aluminium|Mask stray light between the cover glass and each lens barrel.|
flash-lens|Flash lens|camera|back|3|confirmed|ifixit|Moulded polycarbonate|Fresnel steps spread the LED light over the wide camera's field of view.|
frame-rail|Side frame|enclosure|frame|1|confirmed|xray|Aluminium, polished|The structural spine. Everything screws or glues to it.|Outer size 166.9 by 76.0 by 8.8 mm. The openings for keys, SIM, USB-C and the speaker are cut in this model, not painted on.
antenna-breaks|Antenna breaks|connectivity|frame|3|confirmed|xray|Injection-moulded polymer|Split the metal frame into electrically separate sections that can work as antennas.|Positions follow the bright gaps in the X-ray scan.
midframe-plate|Midframe plate|enclosure|frame|1|confirmed|ifixit|Die-cast alloy|Carries the display on one face and the battery and boards on the other, and spreads heat.|
battery-well|Battery well walls|enclosure|frame|2|approximated|xray|Die-cast alloy|Keep loads away from the soft battery pouch.|
screw-bosses|Screw bosses|enclosure|frame|3|approximated|xray|Threaded alloy inserts|Threaded posts that receive the internal screws.|
button-volume|Volume key|enclosure|frame|2|confirmed|xray|Aluminium|Rocker for volume.|On the right when you face the screen. The X-ray shows it at about 20 mm long.
button-power|Side key|enclosure|frame|2|confirmed|xray|Aluminium|Power, assistant and camera shortcut.|The S20 family dropped the separate Bixby key.
side-key-flex|Side key flex|enclosure|frame|2|approximated|ifixit|Polyimide flex with tactile domes|Turns a key press into an electrical signal.|
sim-tray|SIM and microSD tray|enclosure|frame|2|confirmed|xray|Aluminium with moulded carrier|Holds two nano-SIM cards, or one SIM and a microSD card.|Slides in from the top edge, directly over the reader on the main board.
sim-gasket|SIM tray seal|enclosure|frame|3|approximated|none|Silicone|Seals the tray opening.|
usb-gasket|USB-C seal|enclosure|frame|3|approximated|none|Silicone|Seals the port against the frame.|
speaker-mesh|Speaker mesh|audio|frame|3|approximated|none|Woven steel|Lets sound out and keeps dust and water out.|
vapor-chamber|Copper vapour chamber|cooling|frame|2|approximated|gsma-td|Copper, sealed, with wicking structure|Spreads heat from the processor across the midframe. Water inside evaporates at the hot spot and condenses where it is cooler.|A teardown confirmed the copper chamber and found no thermal paste on the chipset. Its outline here is an approximation.
display-glass|Front cover glass|display|display|2|confirmed|ifixit|Gorilla Glass 6, 0.55 mm (modelled)|Outer surface you touch, with a slight curve at the long edges.|
touch-layer|Touch layer|display|display|2|schematic|ifixit|Transparent electrode mesh|Senses fingers 240 times a second.|In the real panel this layer is printed on the OLED stack. It is separated here so you can see it.
amoled-panel|AMOLED panel|display|display|2|confirmed|ifixit|OLED on flexible substrate|Every pixel makes its own light, so black pixels are simply off.|6.9 inches, 3200 by 1440, about 511 pixels per inch.
display-cushion|Light-blocking cushion|display|display|2|schematic|none|Black foam laminate|Absorbs shock and stops light leaking through the panel.|
display-copper|Copper backing|display|display|2|confirmed|ifixit|Copper foil|Shields the panel electrically and spreads its heat.|The bright copper sheet is the first thing you see when the display comes off.
fingerprint-sensor|Ultrasonic fingerprint sensor|display|display|2|approximated|ifixit|Piezoelectric film with flex|Reads the ridges of a finger with sound waves through the glass.|Position and outline are approximate.
display-flex|Display flex|display|flex|2|confirmed|ifixit|Polyimide flex|Carries image data from the main board, over the battery, to the panel.|Marked AMB687TZ01 on the real part. The display is attached by this single cable.
display-driver-flex|Display driver board|display|flex|2|confirmed|ifixit|Flex circuit with touch controller|Hosts the touch controller and power parts for the panel.|
battery-cell|Battery, 5000 mAh|power|batt|1|confirmed|ifixit|Lithium-ion pouch|Stores 19.30 Wh at a nominal 3.86 V.|Model EB-BG988ABY. The X-ray gives a footprint of about 62 by 66 mm.
battery-adhesive|Battery adhesive|power|batt|2|approximated|ifixit|Double-sided film|Holds the cell in its well.|iFixit needed isopropyl alcohol and a suction cup to break it.
battery-pcm|Battery protection circuit|power|batt|2|confirmed|xray|Circuit board under tape|Cuts the cell off if voltage, current or temperature leave the safe range.|
battery-connector|Battery connector|power|flex|2|confirmed|ifixit|Polyimide flex, gold contacts|Links the battery to the main board.|Disconnect this first in any real repair.
wireless-coil|Wireless charging coil|power|coil|2|confirmed|xray|Copper|Receives up to 15 W from a charging pad and can send power to another device.|Concentric turns are clearly visible in the X-ray.
nfc-mst-coil|NFC and MST coil|connectivity|coil|2|approximated|xray|Copper|Outer loop for contactless payment and pairing.|The X-ray shows a second outer coil. Its split between NFC and MST is our reading.
coil-ferrite-sheet|Ferrite sheet|power|coil|2|approximated|ifixit|Soft magnetic composite|Guides the magnetic field into the coil and away from the battery.|
coil-cover-sheet|Coil cover sheet|cooling|coil|2|confirmed|ifixit|Graphite-coloured laminate|Protects the coils and spreads heat towards the rear glass.|
sub-board|USB sub-board|connectivity|sub|1|confirmed|ifixit|Multilayer circuit board|Separate small board for the port, so a worn connector does not mean a new main board.|
sub-board-passives|Sub-board passives|connectivity|sub|3|schematic|ifixit|Ceramic capacitors and resistors|Filter and decouple the supply lines.|Placement is representative, not a copy of the real board.
sub-board-ics|Sub-board chips|connectivity|sub|3|approximated|ifixit|Silicon in moulded packages|Port protection and radio front-end parts.|
sub-connectors|Sub-board connectors|connectivity|sub|3|confirmed|ifixit|Polymer with gold contacts|Mate with the main and antenna flexes.|
mic-bottom|Main microphone|audio|sub|2|approximated|ifixit|MEMS sensor in a metal can|Picks up your voice during calls.|
usb-c-shell|USB-C receptacle|power|sub|2|confirmed|xray|Stainless steel|Charging at up to 45 W, USB 3.2 data and wired audio.|There is no headphone jack.
usb-c-tongue|USB-C tongue|power|sub|3|approximated|none|Glass-filled polymer|Carries the contacts in the middle of the port.|
usb-c-contacts|USB-C contacts|power|sub|3|confirmed|none|Gold-plated copper alloy|Two mirrored rows of twelve, which is why the plug works both ways up.|
main-flex|Main to sub flex|connectivity|flex|1|confirmed|ifixit|Polyimide flex|Joins the main board and the sub-board across the battery.|The real cable carries the REV04 and SUB markings reproduced here.
antenna-flex|Antenna flex|connectivity|flex|2|confirmed|ifixit|Shielded flex|Takes radio signals to the lower antennas. It does the job coaxial cables did in older phones.|No separate coaxial cable could be confirmed for this version, so none is modelled.
main-board|Main board|compute|main|1|confirmed|ti|Multilayer circuit board|Carries the processor, memory, modem and power management.|The outline follows the SM-G988B/DS board photos, including the bays for the cameras and earpiece.
lpddr5-pop|LPDDR5 memory, 12 GB|compute|main|3|confirmed|ti|Stacked DRAM package|Working memory, soldered directly on top of the processor.|Part K3LK4K40BM-BGCN. Stacking keeps the data path a few millimetres long.
soc-solder-balls|Package-on-package balls|compute|main|3|schematic|none|Tin-silver-copper solder|Connect the memory package to the processor package.|Ball count is illustrative.
exynos-990|Exynos 990|compute|main|3|confirmed|ti|7 nm EUV silicon|Runs everything: CPU, GPU, neural unit, image processor.|The die measures 10.74 by 8.55 mm. Snapdragon versions of the phone use a different chip and board.
modem-5123|Exynos Modem 5123|connectivity|main|3|confirmed|ti|7 nm silicon|Handles 5G, LTE and older networks. It is a separate chip from the processor.|
ufs-storage|UFS 3.0 storage, 128 GB|compute|main|3|confirmed|ti|Stacked NAND package|Keeps the system, apps and photos.|Part KLUDG4UHDB-B2D1.
max77705|MAX77705 interface PMIC|power|main|3|confirmed|ti|Silicon|Manages USB-C and charging.|
pca9468|PCA9468 fast charger|power|main|3|confirmed|ti|Silicon|Halves the voltage and doubles the current close to the battery, so less heat is made in the cable.|
s2bb246|S2BB246 converter|power|main|3|confirmed|ti|Silicon|DC to DC conversion.|
sm5800-main|SM 5800 supply modulator|connectivity|main|3|confirmed|ti|Silicon|Feeds the radio amplifiers only as much voltage as the signal needs.|
cs35l40-main|CS35L40 amplifier|audio|main|3|confirmed|ti|Silicon|Boosted amplifier for a loudspeaker.|One of two on the Exynos boards.
wifi-bt|Wi-Fi and Bluetooth module|connectivity|main|3|confirmed|ti|Shielded module|Wi-Fi 6 and Bluetooth 5.0 in one package.|Made by Samsung Electro-Mechanics.
fem-qm78078|QM78078 front end|connectivity|main|3|confirmed|ti|Multi-chip module|Amplifies and filters cellular signals.|
pam-452|452 power amplifier|connectivity|main|3|confirmed|ti|Multi-chip module|Radio transmit amplifier.|
pmic-5203|Shannon 5203 PMIC|power|main|3|confirmed|ti|Silicon|Supplies system rails.|
pmic-5311|Shannon 5311 PMIC|power|main|3|confirmed|ti|Silicon|Supplies system rails.|
pmic-5200a|Shannon 5200A PMIC|power|main|3|confirmed|ti|Silicon|Supplies system rails.|Sits behind the processor, on the other side of the board.
gnss-bcm47755|BCM47755 GNSS hub|connectivity|main|3|confirmed|ti|Silicon|Dual-frequency satellite positioning.|
pmic-cam-b03|S2MPB03 camera PMIC|camera|main|3|confirmed|ti|Silicon|Clean supply rails for the cameras.|
pmic-cam-b02|S2MPB02 camera PMIC|camera|main|3|confirmed|ti|Silicon|Clean supply rails for the cameras.|
main-passives-front|Passives, display side|compute|main|3|schematic|ti|Ceramic capacitors and resistors|Decouple the supply next to each chip.|Placement is representative, not a copy of the real board.
main-passives-back|Passives, rear side|compute|main|3|schematic|ti|Ceramic capacitors and resistors|Decouple the supply next to each chip.|Placement is representative, not a copy of the real board.
main-connectors|Board connectors|compute|main|3|confirmed|ti|Polymer with gold contacts|Sockets for cameras and stacked boards.|
sim-reader|SIM and microSD reader|connectivity|main|2|confirmed|ti|Pressed steel cage|Contacts for the cards in the tray.|
board-interposer|Board interposer|compute|main|2|approximated|ti|Circuit frame with plated vias|Spacer that joins two boards electrically and leaves room for parts between them.|The rows of vias are visible along the edges in the TechInsights photos.
rf-board|Radio board|connectivity|main|2|confirmed|ti|Multilayer circuit board|Second storey of the board stack, dedicated to 5G radio.|Stacking boards freed the area that the large battery and cameras take.
rf-5510|Exynos RF 5510 transceiver|connectivity|main|3|confirmed|ti|Silicon|Converts between radio frequencies and data for the modem.|
afem-9130|AFEM-9130 front end|connectivity|main|3|confirmed|ti|Multi-chip module|Filters and amplifies many cellular bands at once.|
fem-murata|Murata front end|connectivity|main|3|confirmed|ti|Multi-chip module|Filters and amplifies cellular bands.|
sky77365|SKY77365 amplifier|connectivity|main|3|confirmed|ti|Multi-chip module|Transmit amplifier for older networks.|
s2miw04|S2MIW04 wireless power receiver|power|main|3|confirmed|ti|Silicon|Rectifies the current from the charging coil.|
sm5800-rf|SM 5800 modulators, pair|connectivity|main|3|confirmed|ti|Silicon|Envelope tracking for the 5G amplifiers.|
nfc-sen4xs2|SEN4XS2 NFC module|connectivity|main|3|confirmed|ti|Silicon|Contactless radio with a secure element for payment keys.|Snapdragon versions use an NXP part instead.
cs35l40-rf|CS35L40 amplifier, second|audio|main|3|confirmed|ti|Silicon|Drives the second channel of the stereo pair.|
mst-s2mis0a|S2MIS0A MST driver|power|main|3|confirmed|ti|Silicon|Emulates a magnetic card swipe.|
haptic-cs40l25|CS40L25 haptic driver|audio|main|3|confirmed|ti|Silicon|Shapes the drive signal so vibrations start and stop crisply.|
rf-passives|Radio board passives|connectivity|main|3|schematic|ti|Ceramic capacitors and inductors|Match and filter radio lines.|Placement is representative.
rf-connectors|Radio board sockets|connectivity|main|3|confirmed|ifixit|Polymer with gold contacts|Mate with the main and antenna flexes.|
shield-rf|Radio shield can|connectivity|main|2|approximated|ifixit|Tinned steel|Stops radio parts interfering with each other and with the cameras.|
shield-power|Modulator shield can|connectivity|main|2|approximated|ifixit|Tinned steel|Contains switching noise from the supply modulators.|
connector-board|Connector board|compute|main|2|confirmed|ti|Small stacked circuit board|Lifts the display and key connectors over the camera supply chips.|
imu-lsm6dso|Motion sensor|sensors|main|3|approximated|ti|MEMS|Accelerometer and gyroscope for rotation, steps and camera stabilisation.|The chip is confirmed. Its exact position is approximate.
baro-lps22hh|Pressure sensor|sensors|main|3|approximated|ti|MEMS|Barometer that resolves height changes of a single floor.|The chip is confirmed. Its exact position is approximate.
conn-board-sockets|Connector board sockets|compute|main|3|confirmed|ifixit|Polymer with gold contacts|Socket for the display flex and the link to the main board.|
speaker-enclosure|Loudspeaker module|audio|ant|1|confirmed|ifixit|Moulded polymer|Sealed back volume for the speaker, and carrier for the lower antennas.|
antenna-bottom|Lower antennas|connectivity|ant|2|approximated|ifixit|Laser-structured metal traces|Main cellular antennas, plated straight onto the plastic.|
speaker-driver|Loudspeaker basket|audio|ant|2|confirmed|xray|Steel|Frame that holds the moving parts.|
speaker-membrane|Loudspeaker membrane|audio|ant|3|approximated|none|Polymer film with stiff centre|Moves the air.|
speaker-voice-coil|Loudspeaker voice coil|audio|ant|3|approximated|xray|Copper|Current in this coil pushes against the magnet and drives the membrane.|
speaker-magnet|Loudspeaker magnet|audio|ant|3|approximated|xray|Neodymium|Provides the fixed field for the voice coil.|The darkest block at the lower left of the X-ray.
earpiece|Earpiece speaker|audio|sub|2|confirmed|xray|Steel, polymer, neodymium|Call audio, and the upper channel for stereo sound.|It fires upwards from behind the display through a hairline gap above the glass.
haptic-housing|Vibration motor housing|audio|sub|2|confirmed|xray|Steel|Case of the linear actuator.|About 10 by 10 mm in the X-ray.
haptic-coil|Vibration motor coil|audio|sub|3|schematic|none|Copper|Pushes the moving mass back and forth.|
haptic-mass|Vibration motor mass|audio|sub|3|schematic|none|Tungsten alloy with magnets|The weight you feel moving.|
mic-top|Upper microphone|audio|main|2|approximated|none|MEMS sensor in a metal can|Noise cancelling and stereo recording.|
antenna-carrier|Upper antenna carrier|connectivity|ant|1|approximated|ifixit|Moulded polymer|Holds the upper antennas and presses board connectors into place.|This version has no millimetre-wave modules. Those belong to US phones only.
antenna-top|Upper antennas|connectivity|ant|2|approximated|ifixit|Laser-structured metal traces|Wi-Fi, GPS and cellular diversity antennas.|
board-shield-plate|Board cover plate|connectivity|ant|2|confirmed|ifixit|Pressed steel|Holds the board connectors down and shields them.|
camera-bracket|Camera bracket|camera|cam|2|confirmed|ifixit|Cast alloy|Aligns the wide and periscope modules to each other.|
wide-can|Wide camera cover|camera|cam|2|confirmed|ifixit|Pressed steel|Shields the actuator and protects the lens.|
wide-ois-frame|Wide camera actuator frame|camera|cam|3|approximated|ifixit|Polymer and spring steel|Lets the whole lens float so it can move for focus and stabilisation.|
wide-magnets|Wide camera OIS magnets|camera|cam|3|approximated|xray|Neodymium|Four magnets turn coil current into lens movement.|
wide-ois-coils|Wide camera OIS coils|camera|cam|3|schematic|none|Copper|Push the lens sideways to cancel hand shake.|
wide-barrel|Wide lens barrel|camera|cam|3|confirmed|ifixit|Blackened polymer|Holds the lens elements in line.|
wide-lens-*|Wide lens element *|camera|cam|3|schematic|none|Moulded optical plastic|@wide|Samsung has not published the element count or shapes. This stack is schematic.
wide-ir-filter|Wide camera infrared filter|camera|cam|3|approximated|none|Coated glass|Removes infrared light the eye cannot see but the sensor can.|
wide-sensor|108 MP sensor|camera|cam|3|confirmed|samsung-hm1|Silicon, ISOCELL Bright HM1|Turns light into 108 million samples.|1/1.33 inch, 0.8 µm pixels. Nine neighbours combine into one 2.4 µm pixel for 12 MP photos.
wide-substrate|Wide sensor board|camera|cam|3|approximated|ifixit|Circuit board|Carries the sensor and its supply parts.|
wide-flex|Wide camera flex|camera|cam|3|confirmed|ifixit|Polyimide flex|Sends image data to the processor.|The real cable is printed with the text Z3_HM1.
tele-shield|Periscope cover|camera|cam|2|confirmed|ifixit|Pressed steel|Shields the periscope and carries its rectangular opening.|
tele-housing|Periscope housing|camera|cam|2|confirmed|ifixit|Blackened polymer|Light-tight tunnel that holds prism, lenses and sensor in one line.|About 29 mm long. As an upright lens it would stand far out of the phone.
tele-prism|Periscope prism|camera|cam|3|confirmed|ifixit|Optical glass|Turns incoming light by 90 degrees, along the width of the phone.|
tele-prism-holder|Prism carrier|camera|cam|3|confirmed|ifixit|Polymer|Tilts the prism in tiny steps to cancel hand shake.|
tele-prism-coils|Prism OIS coils|camera|cam|3|confirmed|ifixit|Copper|Drive the prism carrier.|iFixit photographed the copper coils and magnets under the prism.
tele-prism-magnets|Prism OIS magnets|camera|cam|3|approximated|ifixit|Neodymium|Attached to the prism carrier, they react to the coils.|
tele-bearings|Prism bearings|camera|cam|3|confirmed|ifixit|Ceramic balls|Let the prism tilt with almost no friction.|
tele-rails|Focus rails|camera|cam|3|confirmed|ifixit|Polished steel|The lens carriage slides along these to focus.|
tele-carriage|Periscope lens carriage|camera|cam|3|approximated|ifixit|Blackened polymer|Moves the lens group along the tunnel.|
tele-lens-*|Periscope lens element *|camera|cam|3|schematic|none|Optical glass and plastic|@tele|Element count and shapes are schematic.
tele-ir-filter|Periscope infrared filter|camera|cam|3|approximated|none|Coated glass|Removes infrared light before the sensor.|
tele-sensor|48 MP periscope sensor|camera|cam|3|confirmed|ifixit|Silicon|Stands upright at the end of the tunnel.|1/2 inch, 0.8 µm pixels, combined four to one for 12 MP output.
tele-flex|Periscope flex|camera|cam|3|confirmed|ifixit|Polyimide flex|Connects sensor, focus and stabilisation.|
uw-can|Ultra-wide cover|camera|cam|2|confirmed|ifixit|Cast alloy|Holds the ultra-wide module.|
uw-barrel|Ultra-wide barrel|camera|cam|3|confirmed|ifixit|Blackened polymer|Holds the lens elements in line.|
uw-lens-*|Ultra-wide lens element *|camera|cam|3|schematic|none|Moulded optical plastic|@uw|Element count and shapes are schematic.
uw-sensor|12 MP ultra-wide sensor|camera|cam|3|approximated|gsma|Silicon|Fewer but larger pixels, 1.4 µm each.|
uw-flex|Ultra-wide flex|camera|cam|3|confirmed|ifixit|Polyimide flex|Sends image data to the board.|
tof-can|DepthVision receiver cover|camera|cam|2|confirmed|ifixit|Pressed steel|Shields the time-of-flight receiver.|
tof-lens|DepthVision lens|camera|cam|3|approximated|ifixit|Moulded optical plastic|Collects returning infrared light.|
tof-sensor|DepthVision sensor|camera|cam|3|approximated|gsma|Silicon, 0.3 MP|Measures how long infrared light takes to come back.|
tof-emitter|DepthVision emitter|camera|main|2|confirmed|ti|Infrared laser array|Lights the scene with pulsed infrared you cannot see.|
flash-led|LED flash|camera|main|2|confirmed|ti|LED with silicone lens|Lights the scene for photos and works as a torch.|
front-can|40 MP selfie camera|camera|cam|2|confirmed|xray|Moulded housing|Looks through the hole in the display.|Its sensor has 0.7 µm pixels, which TechInsights described as the first at that size.
front-lens|Selfie camera lens|camera|cam|3|approximated|xray|Moulded optical plastic|Narrow nose that fits the punch hole.|
front-flex|Selfie camera flex|camera|cam|3|approximated|ifixit|Polyimide flex|Runs around the earpiece to the main board.|
screw-**|Phillips screw *|fasteners|screws|2|confirmed|xray|Steel|Holds carriers and boards to the midframe.|All internal screws are the same type. Position read from the X-ray.
"""

LENS_ROLE = {
    "wide": ["Collects light and starts bending it. The shape sets the f/1.8 opening.", "Negative element that corrects colour error from the first.", "Balances spherical error across the opening.",
             "Flattens the image towards the edges.", "Bends oblique rays before they reach the corners.", "Reduces distortion.", "Field element that steers light almost straight into the pixels."],
    "tele": ["Collects the light coming out of the prism.", "Corrects colour error, which matters more at long focal lengths.", "Main converging element of the moving group.", "Negative element that lengthens the focal length.", "Evens out sharpness across the sensor."],
    "uw": ["Strongly curved front element that accepts light from 120 degrees.", "Straightens steep rays.", "Main converging element.", "Corrects colour error.", "Pulls the picture flat at the corners."],
}
COUNT = {"wide-lens-*": 7, "tele-lens-*": 5, "uw-lens-*": 5, "screw-**": 20}

SPECS = {
    "battery-cell": [["Typical capacity", "5000 mAh"], ["Energy", "19.30 Wh"], ["Rated capacity", "4855 mAh"], ["Voltage", "3.86 V"], ["Model", "EB-BG988ABY"]],
    "exynos-990": [["Process", "7 nm LPP EUV"], ["CPU", "2 M5, 2 Cortex-A76, 4 Cortex-A55"], ["GPU", "Mali-G77 MP11"], ["Die", "10.74 × 8.55 mm"]],
    "lpddr5-pop": [["Capacity", "12 GB"], ["Data rate", "up to 5500 Mb/s"], ["Part", "K3LK4K40BM-BGCN"]],
    "ufs-storage": [["Capacity", "128 GB"], ["Standard", "UFS 3.0"], ["Part", "KLUDG4UHDB-B2D1"]],
    "amoled-panel": [["Diagonal", "6.9 in"], ["Resolution", "3200 × 1440"], ["Refresh", "60 Hz QHD+, 120 Hz FHD+"], ["HDR", "HDR10+"]],
    "wide-sensor": [["Resolution", "108 MP"], ["Format", "1/1.33 in"], ["Pixel", "0.8 µm, 2.4 µm combined"], ["Aperture", "f/1.8"], ["Equivalent", "26 mm"]],
    "tele-sensor": [["Resolution", "48 MP"], ["Format", "1/2 in"], ["Pixel", "0.8 µm"], ["Aperture", "f/3.5"], ["Equivalent", "102 mm"]],
    "uw-sensor": [["Resolution", "12 MP"], ["Pixel", "1.4 µm"], ["Aperture", "f/2.2"], ["Equivalent", "13 mm"]],
    "tof-sensor": [["Resolution", "0.3 MP"]], "front-can": [["Resolution", "40 MP"], ["Aperture", "f/2.2"], ["Pixel", "0.7 µm"]],
    "frame-rail": [["Height", "166.9 mm"], ["Width", "76.0 mm"], ["Depth", "8.8 mm"], ["Mass", "222 g"]],
    "usb-c-shell": [["Wired charging", "up to 45 W"], ["Data", "USB 3.2"]], "wireless-coil": [["Wireless charging", "up to 15 W"]],
    "wifi-bt": [["Wi-Fi", "802.11ax"], ["Bluetooth", "5.0"]], "modem-5123": [["Networks", "5G sub-6 GHz, LTE"]],
}

RELATED = {
    "exynos-990": ["lpddr5-pop", "ufs-storage", "modem-5123", "vapor-chamber"], "battery-cell": ["battery-pcm", "battery-connector", "wireless-coil", "pca9468"],
    "wide-sensor": ["wide-barrel", "wide-ir-filter", "wide-flex", "exynos-990"], "tele-prism": ["tele-prism-holder", "tele-prism-coils", "tele-lens-1", "periscope-window"],
    "tele-sensor": ["tele-ir-filter", "tele-carriage", "tele-prism", "tele-flex"], "amoled-panel": ["display-glass", "touch-layer", "display-copper", "display-flex"],
    "modem-5123": ["rf-5510", "exynos-990", "antenna-bottom"], "wireless-coil": ["coil-ferrite-sheet", "s2miw04", "nfc-mst-coil"], "nfc-mst-coil": ["nfc-sen4xs2", "mst-s2mis0a"],
    "haptic-housing": ["haptic-mass", "haptic-coil", "haptic-cs40l25"], "speaker-enclosure": ["speaker-driver", "speaker-membrane", "antenna-bottom", "cs35l40-main"],
    "vapor-chamber": ["exynos-990", "midframe-plate"], "sim-tray": ["sim-reader", "sim-gasket"], "usb-c-shell": ["sub-board", "usb-c-contacts", "main-flex"], "main-board": ["exynos-990", "rf-board", "main-flex", "camera-bracket"],
    "earpiece": ["cs35l40-rf", "speaker-enclosure"], "periscope-window": ["tele-prism", "tele-shield"], "display-glass": ["touch-layer", "amoled-panel"], "tof-emitter": ["tof-sensor", "tof-lens"],
}

z = lambda v: (0, 0, v)
# extra offsets on top of the group stand-off: id -> (level 2, level 3); level 3 is cumulative
EXTRA = {
    "back-adhesive": (z(-12), z(-12)), "back-logo": (z(0), z(5)), "camera-island-ring": (z(20), z(20)), "island-gasket": (z(8), z(8)), "camera-lens-rings": (z(30), z(31)), "flash-lens": (z(30), z(31)),
    "camera-glass": (z(40), z(42)), "space-zoom-mark": (z(40), z(46)), "periscope-window": (z(52), z(56)),
    "button-volume": ((-14, 0, 0), (-16, 0, 0)), "button-power": ((-14, 0, 0), (-16, 0, 0)), "side-key-flex": (z(12), z(14)), "sim-tray": ((0, 42, 0), (0, 52, 0)), "sim-gasket": (z(0), (0, 12, 0)),
    "usb-gasket": (z(0), (0, -12, 0)), "speaker-mesh": (z(0), (0, -12, 0)), "vapor-chamber": (z(12), z(14)), "antenna-breaks": (z(0), z(0)),
    "fingerprint-sensor": (z(10), z(12)), "display-copper": (z(0), z(0)), "display-cushion": (z(-11), z(-13)), "amoled-panel": (z(-24), z(-28)), "touch-layer": (z(-37), z(-43)), "display-glass": (z(-52), z(-60)),
    "display-driver-flex": (z(-12), z(-12)), "main-flex": (z(8), z(10)), "antenna-flex": (z(4), z(5)), "battery-connector": (z(-6), z(-16)),
    "battery-adhesive": (z(-9), z(-9)), "battery-pcm": ((0, 9, 0), (0, 10, 0)),
    "coil-ferrite-sheet": (z(-12), z(-13)), "coil-cover-sheet": (z(12), z(14)), "nfc-mst-coil": (z(-4), z(-5)), "wireless-coil": (z(2), z(4)),
    "sub-board-ics": (z(0), z(7)), "sub-connectors": (z(0), z(7)), "mic-bottom": (z(5), z(9)), "sub-board-passives": (z(0), z(0)),
    "usb-c-shell": ((0, -12, 0), (0, -26, 0)), "usb-c-tongue": ((0, -12, 0), (0, -13, 0)), "usb-c-contacts": ((0, -12, 0), (0, -13, 7)),
    "haptic-housing": (z(0), z(22)), "haptic-mass": (z(0), z(11)), "haptic-coil": (z(0), z(0)), "earpiece": (z(0), z(0)),
    "sim-reader": (z(-10), z(-14)), "board-interposer": (z(10), z(14)), "connector-board": (z(14), z(20)), "conn-board-sockets": (z(14), z(20)), "imu-lsm6dso": (z(14), z(27)), "baro-lps22hh": (z(14), z(27)),
    "shield-rf": (z(32), z(46)), "shield-power": (z(32), z(46)), "rf-board": (z(20), z(28)), "rf-passives": (z(20), z(28)), "rf-connectors": (z(20), z(28)),
    "lpddr5-pop": (z(0), z(-22)), "soc-solder-balls": (z(0), z(-15)), "exynos-990": (z(0), z(-8)), "mic-top": (z(6), z(9)), "tof-emitter": (z(6), z(12)), "flash-led": (z(6), z(12)), "main-connectors": (z(0), z(0)),
    "speaker-driver": (z(-14), z(-20)), "speaker-magnet": (z(-14), z(-11)), "speaker-voice-coil": (z(-14), z(-26)), "speaker-membrane": (z(-14), z(-32)), "antenna-bottom": (z(9), z(12)), "antenna-top": (z(9), z(12)), "board-shield-plate": (z(-12), z(-14)),
    "camera-bracket": (z(-15), z(-16)),
}
for c in ("rf-5510", "afem-9130", "fem-murata", "sky77365", "s2miw04", "sm5800-rf"):
    EXTRA[c] = (z(20), z(36))
for c in ("nfc-sen4xs2", "cs35l40-rf", "mst-s2mis0a", "haptic-cs40l25"):
    EXTRA[c] = (z(20), z(21))
for c in ("modem-5123", "ufs-storage", "max77705", "pca9468", "s2bb246", "sm5800-main", "cs35l40-main"):
    EXTRA[c] = (z(0), z(-9))
for c in ("wifi-bt", "fem-qm78078", "pam-452", "pmic-5203", "pmic-5311", "pmic-5200a", "gnss-bcm47755", "pmic-cam-b03", "pmic-cam-b02"):
    EXTRA[c] = (z(0), z(7))

# Bench offsets (mm) used by Camera Lab, where each module is opened along its own optical axis
BENCH = {
    "wide-can": z(44), "wide-barrel": z(33), "wide-magnets": z(-1), "wide-ois-frame": z(-6), "wide-ois-coils": z(-11), "wide-ir-filter": z(-16), "wide-sensor": z(-21), "wide-substrate": z(-26), "wide-flex": z(-26),
    "tele-shield": z(20), "tele-housing": z(-15), "tele-prism": (-10, 0, 0), "tele-prism-holder": (-10, 0, -6), "tele-prism-magnets": (-10, 0, -6), "tele-bearings": (-10, 0, -10), "tele-prism-coils": (-10, 0, -15), "tele-rails": z(-11), "tele-carriage": z(-9),
    "tele-ir-filter": (16, 0, 0), "tele-sensor": (22, 0, 0), "tele-flex": z(-15),
    "uw-can": z(28), "uw-barrel": z(20), "uw-sensor": z(-12), "uw-flex": z(-12), "tof-can": z(16), "tof-lens": z(9), "tof-sensor": z(-3),
    "front-can": z(5), "front-lens": z(-5), "front-flex": z(5),
}
for i, v in enumerate((27, 22.5, 18.5, 14.5, 10.5, 7, 3.5)):
    BENCH["wide-lens-%d" % (i + 1)] = z(v)
for i, v in enumerate((-3, 0, 3.5, 7, 11)):
    BENCH["tele-lens-%d" % (i + 1)] = (v, 0, 0)
for i, v in enumerate((13, 8.5, 4, -.5, -5)):
    BENCH["uw-lens-%d" % (i + 1)] = z(v)

# In-phone offsets for the opened camera modules, plus sideways spread so they do not touch
SPREAD = {"wide": (-5, 1, 0), "tele": (-5, -9, 0), "uw": (-5, 12, 0), "tof": (9, 5, 0), "front": (8, 14, 0)}
PHONE_LIFT = {"tele-shield": 40, "tele-prism": 26, "tele-prism-holder": 18, "tele-prism-magnets": 18, "tele-prism-coils": 0, "tele-bearings": 11, "tele-carriage": 14, "tele-rails": 7, "tele-ir-filter": 26, "tele-sensor": 10, "tele-housing": 0, "tele-flex": 0}
for i in range(5):
    PHONE_LIFT["tele-lens-%d" % (i + 1)] = 26


def rows():
    for line in ROWS.strip().splitlines():
        f = [x.strip() for x in line.split("|")]
        assert len(f) == 10, line
        if "*" in f[0]:
            n = COUNT[f[0]]
            for i in range(1, n + 1):
                r = list(f)
                r[0] = f[0].replace("**", "%02d" % i).replace("*", str(i))
                r[1] = f[1].replace("*", str(i))
                if r[8].startswith("@"):
                    r[8] = LENS_ROLE[r[8][1:]][i - 1]
                yield r
        else:
            yield f


def offsets(pid, group):
    base = GROUPS[group][1]
    fam = pid.split("-")[0]
    if group == "cam" and fam in SPREAD:
        s = SPREAD[fam]
        b = BENCH.get(pid, (0, 0, 0))
        up = PHONE_LIFT.get(pid)
        low = min(v[2] for k, v in BENCH.items() if k.startswith(fam + "-"))
        l3 = up if up is not None else b[2] - low
        x3 = b[0] * .35 if fam == "tele" else 0
        return [(0, 0, base[0]), (s[0], s[1], base[1]), (s[0] * 1.6 + x3, s[1] * 1.6, base[2] + l3)]
    e2, e3 = EXTRA.get(pid, ((0, 0, 0), (0, 0, 0)))
    return [(0, 0, base[0]), (e2[0], e2[1], base[1] + e2[2]), (e3[0], e3[1], base[2] + e3[2])]
