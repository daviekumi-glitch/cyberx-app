import 'package:dio/dio.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../config/env.dart';
import 'api_exception.dart';

/// Thin, typed wrapper around the shared Supabase Edge Functions.
class ApiClient {
  ApiClient({required this._supabase, Dio? dio})
    : _dio =
          dio ??
          Dio(
            BaseOptions(
              baseUrl:
                  '${Env.supabaseUrl.replaceAll(RegExp(r'/$'), '')}/functions/v1',
              connectTimeout: const Duration(seconds: 15),
              receiveTimeout: const Duration(seconds: 30),
              headers: {'content-type': 'application/json'},
            ),
          );

  final SupabaseClient _supabase;
  final Dio _dio;

  Future<Map<String, dynamic>> get(String path) =>
      _send(() => _dio.get<Map<String, dynamic>>(path));

  Future<Map<String, dynamic>> post(String path, {Object? body}) =>
      _send(() => _dio.post<Map<String, dynamic>>(path, data: body));

  Future<Map<String, dynamic>> patch(String path, {Object? body}) =>
      _send(() => _dio.patch<Map<String, dynamic>>(path, data: body));

  Future<Map<String, dynamic>> _send(
    Future<Response<Map<String, dynamic>>> Function() request,
  ) async {
    final session = _supabase.auth.currentSession;
    if (session == null) {
      throw const ApiException(
        'unauthorized',
        'Sign in to continue.',
        statusCode: 401,
      );
    }

    _dio.options.headers['authorization'] = 'Bearer ${session.accessToken}';
    _dio.options.headers['apikey'] = Env.supabaseAnonKey;

    try {
      final response = await request();
      return response.data ?? <String, dynamic>{};
    } on DioException catch (error) {
      final payload = error.response?.data;
      final envelope = payload is Map<String, dynamic>
          ? payload['error']
          : null;
      if (envelope is Map<String, dynamic>) {
        throw ApiException(
          envelope['code'] as String? ?? 'internal_error',
          envelope['message'] as String? ?? 'The request failed.',
          statusCode: error.response?.statusCode,
          details: envelope['details'],
        );
      }
      if (error.type == DioExceptionType.connectionTimeout ||
          error.type == DioExceptionType.connectionError) {
        throw const ApiException('network_error', 'You appear to be offline.');
      }
      throw ApiException(
        'internal_error',
        'The request failed.',
        statusCode: error.response?.statusCode,
      );
    }
  }
}
