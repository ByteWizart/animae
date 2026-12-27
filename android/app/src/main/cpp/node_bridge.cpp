#include <jni.h>
#include <cstring>
#include <string>
#include <vector>
#include "node.h"

// Inicia o Node (bloqueia a thread enquanto o servidor roda). O libuv exige os argumentos num bloco contínuo de memória.
extern "C" JNIEXPORT jint JNICALL
Java_br_com_animae_NodeServer_startNode(JNIEnv *env, jclass, jobjectArray args) {
    jsize argc = env->GetArrayLength(args);
    std::vector<std::string> list;
    size_t total = 0;
    for (jsize i = 0; i < argc; i++) {
        auto s = (jstring) env->GetObjectArrayElement(args, i);
        const char *c = env->GetStringUTFChars(s, nullptr);
        list.emplace_back(c);
        env->ReleaseStringUTFChars(s, c);
        total += list.back().size() + 1;
    }
    static std::vector<char> block;
    static std::vector<char *> argv;
    block.assign(total, 0);
    char *p = block.data();
    for (auto &a : list) {
        std::memcpy(p, a.c_str(), a.size());
        argv.push_back(p);
        p += a.size() + 1;
    }
    return node::Start(argc, argv.data());
}
