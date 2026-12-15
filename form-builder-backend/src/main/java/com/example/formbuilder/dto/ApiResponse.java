package com.example.formbuilder.dto;

import java.time.Instant;
import java.util.List;

public record ApiResponse<T>(boolean success, String message, T data, List<ApiError> errors,
                             Instant timestamp, String path) {
    public static <T> ApiResponse<T> ok(String message, T data, String path) {
        return new ApiResponse<>(true, message, data, List.of(), Instant.now(), path);
    }

    public static ApiResponse<Void> error(String message, List<ApiError> errors, String path) {
        return new ApiResponse<>(false, message, null, errors, Instant.now(), path);
    }
}
