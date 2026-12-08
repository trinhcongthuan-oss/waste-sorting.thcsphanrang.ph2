// ======================================
// GREEN VISION AI - CAMERA
// ======================================

let cameraStream = null;

let currentImage = null;
// Quản lý URL ảnh tạm để tránh chiếm dụng bộ nhớ
let currentImageURL = null;

function releaseCurrentImageURL() {

    if (currentImageURL) {

        URL.revokeObjectURL(currentImageURL);

        currentImageURL = null;
    }
}

// Các thành phần giao diện
const camera = document.getElementById("camera");
const preview = document.getElementById("preview");
const placeholder = document.getElementById("cameraPlaceholder");

const startCameraBtn =
    document.getElementById("startCameraBtn");

const captureBtn =
    document.getElementById("captureBtn");

const stopCameraBtn =
    document.getElementById("stopCameraBtn");

const imageInput =
    document.getElementById("imageInput");

const predictBtn =
    document.getElementById("predictBtn");

const cameraSelect =
    document.getElementById("cameraSelect");
let selectedFacingMode = "environment";

// Mở camera
async function startCamera() {

    try {

        if (!navigator.mediaDevices ||
            !navigator.mediaDevices.getUserMedia) {

            throw new Error(
                "Trình duyệt không hỗ trợ camera hoặc trang chưa chạy trên HTTPS/localhost."
            );
        }

        stopCamera();


        cameraStream = await navigator.mediaDevices.getUserMedia({

            video: {
                facingMode: {
                    ideal: selectedFacingMode
                },
                width: {
                    ideal: 1280
                },
                height: {
                    ideal: 720
                }
            },

            audio: false
        });


        
camera.srcObject = cameraStream;

await camera.play();

// Thu hồi URL ảnh đã chọn trước đó
releaseCurrentImageURL();

// Xóa ảnh cũ
currentImage = null;
preview.src = "";

camera.classList.remove("hidden");
preview.classList.add("hidden");
placeholder.classList.add("hidden");

captureBtn.disabled = false;
stopCameraBtn.disabled = false;

predictBtn.disabled = true;


        resetResult();


    } catch (error) {

        console.error("Lỗi camera:", error);

        let message = "";

        switch (error.name) {

            case "NotAllowedError":
                message =
                    "Bạn chưa cấp quyền truy cập camera. " +
                    "Hãy vào cài đặt trình duyệt và cho phép sử dụng camera.";
                break;

            case "NotFoundError":
                message =
                    "Không tìm thấy camera trên thiết bị.";
                break;

            case "NotReadableError":
                message =
                    "Camera đang được ứng dụng khác sử dụng. " +
                    "Hãy đóng ứng dụng đó rồi thử lại.";
                break;

            case "OverconstrainedError":
                message =
                    "Camera không đáp ứng được yêu cầu. " +
                    "Bạn hãy thử chọn camera khác.";
                break;

            case "SecurityError":
                message =
                    "Trình duyệt không cho phép truy cập camera. " +
                    "Hãy sử dụng HTTPS hoặc localhost.";
                break;

            default:
                message =
                    "Không thể mở camera. " +
                    "Vui lòng kiểm tra quyền truy cập và thử lại.";
        }

        alert(message);
    }

}

// Chụp ảnh từ camera
function captureImage() {

    if (!cameraStream) return;

    const canvas = document.createElement("canvas");

    canvas.width = camera.videoWidth;
    canvas.height = camera.videoHeight;

    const context = canvas.getContext("2d");

    context.drawImage(
        camera,
        0,
        0,
        canvas.width,
        canvas.height
    );

    const image = new Image();

    image.src = canvas.toDataURL("image/jpeg", 0.9);

    image.onload = () => {

    releaseCurrentImageURL();

    currentImage = image;

        preview.src = image.src;

        preview.classList.remove("hidden");

        camera.classList.add("hidden");

        predictBtn.disabled = !wasteModel;
    };
}

// Tắt camera
function stopCamera() {

    if (cameraStream) {

        cameraStream.getTracks().forEach(track => {
            track.stop();
        });

        cameraStream = null;
    }

    camera.srcObject = null;

    captureBtn.disabled = true;
    stopCameraBtn.disabled = true;
}

// Chọn ảnh từ thiết bị

function handleImageUpload(event) {

    const file = event.target.files[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {

        alert("Vui lòng chọn tệp hình ảnh!");

        return;
    }

    if (file.size > 15 * 1024 * 1024) {

        alert("Ảnh không được vượt quá 15 MB.");

        return;
    }

    stopCamera();

    // Thu hồi URL ảnh cũ
    releaseCurrentImageURL();

    const imageURL = URL.createObjectURL(file);

    currentImageURL = imageURL;

    const image = new Image();

    image.onload = () => {

        // Bỏ qua ảnh cũ nếu người dùng đã chọn ảnh mới
        if (currentImageURL !== imageURL) {
            return;
        }

        currentImage = image;

        preview.src = imageURL;

        preview.classList.remove("hidden");

        camera.classList.add("hidden");

        placeholder.classList.add("hidden");

        predictBtn.disabled = !wasteModel;

        resetResult();
    };

    image.onerror = () => {

        URL.revokeObjectURL(imageURL);

        if (currentImageURL === imageURL) {
            currentImageURL = null;
        }

        alert("Không thể đọc hình ảnh.");
    };

    image.src = imageURL;
}


// Thay đổi camera trước hoặc camera sau
if (cameraSelect) {

    cameraSelect.addEventListener("change", function () {

        selectedFacingMode = cameraSelect.value;

        // Nếu camera đang bật thì mở lại theo lựa chọn mới
        if (cameraStream) {
            startCamera();
        }

    });

}


// Làm mới hình ảnh
function resetCameraView() {

    // Tắt camera
    stopCamera();

    // Thu hồi URL ảnh tạm
    releaseCurrentImageURL();

    // Xóa ảnh hiện tại
    currentImage = null;

    preview.src = "";
    preview.classList.add("hidden");

    camera.classList.add("hidden");

    placeholder.classList.remove("hidden");

    // Khóa nút nhận diện
    predictBtn.disabled = true;

    // Xóa lựa chọn ảnh
    imageInput.value = "";

    // Xóa kết quả nhận diện cũ
    resetResult();
}
