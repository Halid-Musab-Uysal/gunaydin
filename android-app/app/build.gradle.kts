plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.gunaydin.surpriz"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.gunaydin.surpriz"
        minSdk = 24
        targetSdk = 35
        versionCode = 1
        versionName = "1.0"

        // Vercel URL — update here anytime if your domain changes
        buildConfigField("String", "SURPRISE_URL", "\"https://gunaydin-eight.vercel.app\"")
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    buildFeatures {
        buildConfig = true
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.activity:activity-ktx:1.9.3")
}
