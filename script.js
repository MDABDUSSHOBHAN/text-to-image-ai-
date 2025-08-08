// AI Image Generator JS - Vyro.ai API Version
const themeToggle = document.querySelector('.theme-toggle');
const promptBtn = document.querySelector('.prompt-btn'); 
const promptForm = document.querySelector('.prompt-form'); 
const promptInput = document.querySelector('.prompt-input');
const modelSelect = document.getElementById('model-select');
const ratioSelect = document.getElementById('ratio-select');
const countSelect = document.getElementById('count-select');
const gridGallery = document.querySelector(".gallery-grid");

// API Configuration
const API_KEY = "vk-ZZIaG6rIaI5D3MOgOqe9qltqHfqKYyYZEdjsqmmK0Nqst";
const MAX_RETRIES = 3;

// Example prompts
const examplePrompts = [
  "A magic forest with glowing plants and fairy homes among giant mushrooms",
  "An old steampunk airship floating through golden clouds at sunset",
  "A future Mars colony with glass domes and gardens against red mountains",
  "A dragon sleeping on gold coins in a crystal cave",
  "An underwater kingdom with merpeople and glowing coral buildings",
];

// Theme Toggle
themeToggle.addEventListener('click', function () {
  document.body.classList.toggle('dark-theme');
  const isDark = document.body.classList.contains('dark-theme');
  const icon = themeToggle.querySelector("i");
  
  if (icon) {
    icon.className = isDark ? "fa-solid fa-sun" : "fa-solid fa-moon";
  }
  localStorage.setItem('theme', isDark ? 'dark' : 'light');
});

// Update image card with generated image
const updateImageCard = (imgIndex, imgUrl, error = false) => {
    const imgCard = document.getElementById(`img-card-${imgIndex}`);
    if (!imgCard) return;
    
    imgCard.classList.remove("loading");
    
    if (error) {
        imgCard.innerHTML = `
            <div class="error-container">
                <i class="fa-solid fa-triangle-exclamation"></i>
                <p class="error-text">Failed to generate image</p>
            </div>
        `;
    } else {
        imgCard.innerHTML = `
            <img src="${imgUrl}" class="result-img" loading="lazy" />
            <div class="img-overlay">
                <button class="img-download-btn" onclick="downloadImage('${imgUrl}', 'ai-image-${imgIndex}')">
                    <i class="fa-solid fa-download"></i>
                </button>
            </div>
        `;
    }
};

// Download image function
window.downloadImage = (url, filename) => {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || 'ai-generated-image';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
};

// Generate image with Vyro.ai API
const generateImageWithRetry = async (promptText, style, aspectRatio, imgIndex, retries = MAX_RETRIES) => {
    try {
        const formData = new FormData();
        formData.append('prompt', promptText);
        formData.append('style', style);
        formData.append('aspect_ratio', aspectRatio);
        formData.append('seed', Math.floor(Math.random() * 10000));

        const response = await fetch('https://api.vyro.ai/v2/image/generations', {
            method: "POST",
            headers: {
                'Authorization': `Bearer ${API_KEY}`
            },
            body: formData
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.blob();
        updateImageCard(imgIndex, URL.createObjectURL(result));
        return result;
    } catch (error) {
        console.error(`Attempt ${MAX_RETRIES - retries + 1} failed:`, error);
        if (retries > 1) {
            await new Promise(resolve => setTimeout(resolve, 1000 * (MAX_RETRIES - retries + 1)));
            return generateImageWithRetry(promptText, style, aspectRatio, imgIndex, retries - 1);
        } else {
            updateImageCard(imgIndex, null, true);
            return null;
        }
    }
};

// Generate multiple images
const generateImages = async (style, imageCount, aspectRatio, promptText) => {
    const imagePromises = Array.from({ length: imageCount }, (_, i) => 
        generateImageWithRetry(promptText, style, aspectRatio, i)
    );
    
    await Promise.allSettled(imagePromises);
    
    // Enable download all button when all images are generated
    const downloadAllBtn = document.getElementById('download-all-btn');
    if (downloadAllBtn) {
        downloadAllBtn.disabled = false;
        downloadAllBtn.addEventListener('click', () => {
            const images = document.querySelectorAll('.result-img');
            images.forEach((img, index) => {
                setTimeout(() => {
                    downloadImage(img.src, `ai-image-${index}`);
                }, index * 300);
            });
        });
    }
};

// Create placeholder cards with loading spinners
const createImageCard = (style, imageCount, aspectRatio, promptText) => {
    gridGallery.innerHTML = "";
    gridGallery.insertAdjacentHTML('beforebegin', `
        <button id="download-all-btn" class="download-all-btn" disabled>
            <i class="fa-solid fa-download"></i> Download All
        </button>
    `);
    
    for (let i = 0; i < imageCount; i++) {
        gridGallery.innerHTML += `
            <div class="img-card loading" id="img-card-${i}" style="aspect-ratio: ${aspectRatio.replace(':', '/')}">
                <div class="status-container">
                    <div class="spinner"></div>
                    <p class="status-text">Generating...</p>
                </div>
            </div>
        `;
    }
    
    generateImages(style, imageCount, aspectRatio, promptText);
};

// Handle form submission
const handleFormSubmit = (e) => {
    e.preventDefault();
    const style = modelSelect.value;
    const imageCount = parseInt(countSelect.value);
    const aspectRatio = ratioSelect.value || "1:1";
    const promptText = promptInput.value.trim();
    
    if (!promptText) {
        alert("Please enter a prompt");
        return;
    }
    
    if (!style) {
        alert("Please select a style");
        return;
    }
    
    createImageCard(style, imageCount, aspectRatio, promptText);
};

// Fill prompt input with random example prompt
promptBtn.addEventListener('click', () => {
    const prompt = examplePrompts[Math.floor(Math.random() * examplePrompts.length)];
    promptInput.value = prompt;
    promptInput.focus();
});

promptForm.addEventListener("submit", handleFormSubmit);

// Initialize theme from localStorage
if (localStorage.getItem('theme') === 'dark') {
    document.body.classList.add('dark-theme');
    const icon = themeToggle.querySelector("i");
    if (icon) icon.className = "fa-solid fa-sun";
}