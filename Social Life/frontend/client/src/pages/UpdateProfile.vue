<template>
    <section class="content">
        <div class="dashboard">
            <Sidebar />
            <div class="main">
                <Header title="Edit Profile" />
                <div class="profile-edit-container">
                    <!-- Profile Picture Section -->
                    <div class="profile-picture-section">
                        <div class="picture-container">
                            <img :src="previewImage || userData.image || 'https://cdn-icons-png.flaticon.com/512/149/149071.png'"
                                alt="Profile" class="profile-picture" />
                            <div class="picture-overlay" @click="triggerFileInput">
                                <i class="fas fa-camera"></i>
                                <span>Change Photo</span>
                            </div>
                        </div>
                        <input type="file" ref="fileInput" @change="handleImageUpload" accept="image/*"
                            class="file-input" />
                        <p class="picture-help">Click on the image to upload a new profile picture</p>
                    </div>

                    <!-- Profile Form -->
                    <form @submit.prevent="updateProfile" class="profile-form">
                        <div class="form-group">
                            <label for="name">Full Name</label>
                            <input type="text" id="name" v-model="userData.name" class="form-input"
                                placeholder="Enter your full name" required />
                        </div>

                        <div class="form-group">
                            <label for="email">Email Address</label>
                            <input type="email" id="email" v-model="userData.email" class="form-input"
                                placeholder="Enter your email address" required />
                        </div>

                        <div class="form-actions">
                            <button type="submit" :disabled="loading" class="btn btn-save">
                                <span v-if="loading">Saving...</span>
                                <span v-else>Save Changes</span>
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    </section>
</template>

<script lang="ts" setup>
import { ref, onMounted } from "vue";
import axios from "axios";
import { useRouter } from "vue-router";
import Sidebar from "../components/Sidebar.vue";
import Header from "../components/Header.vue";

const router = useRouter();

interface UserData {
    name: string;
    email: string;
    image?: string;
}

const userData = ref<UserData>({
    name: '',
    email: '',
    image: ''
});

const previewImage = ref<string>('');
const fileInput = ref<HTMLInputElement | null>(null);
const loading = ref(false);
const selectedFile = ref<File | null>(null);

// Get current user data
const fetchUserData = async () => {
    try {
        const currentUser = JSON.parse(localStorage.getItem("user") || "{}");
        if (!currentUser.id) {
            alert("User not logged in");
            router.push('/');
            return;
        }

        const res = await axios.get(`http://localhost:3000/api/profile/user/${currentUser.id}`);
        if (res.data.status === 200) {
            userData.value = res.data.user;
        } else {
            console.error("Failed to fetch user data:", res.data.message);
        }
    } catch (err) {
        console.error("Error fetching user data:", err);
        alert("Failed to load user data");
    }
};

// Trigger file input
const triggerFileInput = () => {
    if (fileInput.value) {
        fileInput.value.click();
    }
};

// Handle image upload
const handleImageUpload = (event: Event) => {
    const target = event.target as HTMLInputElement;
    if (target.files && target.files[0]) {
        selectedFile.value = target.files[0];

        // Create preview
        const reader = new FileReader();
        reader.onload = (e) => {
            previewImage.value = e.target?.result as string;
        };
        reader.readAsDataURL(selectedFile.value);
    }
};

// Upload image to server
const uploadImage = async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append('image', file);

    try {
        const res = await axios.post('http://localhost:3000/api/profile/upload-image', formData, {
            headers: {
                'Content-Type': 'multipart/form-data'
            }
        });

        if (res.data.status === 200) {
            return res.data.imageUrl;
        } else {
            throw new Error(res.data.message || 'Failed to upload image');
        }
    } catch (error) {
        console.error('Error uploading image:', error);
        throw error;
    }
};

// Update profile
const updateProfile = async () => {
    try {
        loading.value = true;
        const currentUser = JSON.parse(localStorage.getItem("user") || "{}");

        let imageUrl = userData.value.image;

        // Upload new image if selected
        if (selectedFile.value) {
            imageUrl = await uploadImage(selectedFile.value);
        }

        // Update user data
        const updateData = {
            name: userData.value.name,
            email: userData.value.email,
            image: imageUrl
        };

        const res = await axios.put(`http://localhost:3000/api/profile/user/${currentUser.id}`, updateData);

        if (res.data.status === 200) {
            // Update localStorage with new user data
            const updatedUser = { ...currentUser, ...updateData };
            localStorage.setItem('user', JSON.stringify(updatedUser));

            alert('Profile updated successfully!');
            router.push('/dashboard');
        } else {
            alert(res.data.message || 'Failed to update profile');
        }
    } catch (err: any) {
        console.error('Error updating profile:', err);
        alert(err.response?.data?.message || 'Failed to update profile');
    } finally {
        loading.value = false;
    }
};

onMounted(() => {
    fetchUserData();
});
</script>