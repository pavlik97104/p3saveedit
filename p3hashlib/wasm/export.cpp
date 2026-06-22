#include "../libP3Hash.hpp"
#include <cstdint>
#include <cstring>

extern "C" {

// Decrypt P3Hash layer in place (16-byte blocks; skips all-zero blocks like libP3Hash).
void p3hash_decrypt_buffer(uint8_t* data, int length)
{
    if (length <= 0 || (length % 16) != 0) return;
    libP3Hash h;
    const int blocks = length / 16;
    for (int i = 0; i < blocks; i++) {
        uint8_t* block = data + i * 16;
        uint32_t a, b, c, d;
        std::memcpy(&a, block + 0, 4);
        std::memcpy(&b, block + 4, 4);
        std::memcpy(&c, block + 8, 4);
        std::memcpy(&d, block + 12, 4);
        if (a + b + c + d == 0) continue;
        std::vector<uint32_t> out = h.decryptBlock({a, b, c, d});
        std::memcpy(block + 0, &out[0], 4);
        std::memcpy(block + 4, &out[1], 4);
        std::memcpy(block + 8, &out[2], 4);
        std::memcpy(block + 12, &out[3], 4);
    }
}

void p3hash_encrypt_buffer(uint8_t* data, int length)
{
    if (length <= 0 || (length % 16) != 0) return;
    libP3Hash h;
    const int blocks = length / 16;
    for (int i = 0; i < blocks; i++) {
        uint8_t* block = data + i * 16;
        uint32_t a, b, c, d;
        std::memcpy(&a, block + 0, 4);
        std::memcpy(&b, block + 4, 4);
        std::memcpy(&c, block + 8, 4);
        std::memcpy(&d, block + 12, 4);
        std::vector<uint32_t> out = h.encryptBlock({a, b, c, d});
        std::memcpy(block + 0, &out[0], 4);
        std::memcpy(block + 4, &out[1], 4);
        std::memcpy(block + 8, &out[2], 4);
        std::memcpy(block + 12, &out[3], 4);
    }
}

} // extern "C"
