import type { ViewState, ColorMap, RenderOptions } from '@/types';
import type { SampleGrid, ParametricSurfaceSample, ContourLine } from '@/sampling/grid-types';
import { createShaderProgram } from './shader-program';
import { gridToMesh, parametricToMesh } from './surface-mesh';
import type { SurfaceMesh } from './surface-mesh';
import { applyColorMap } from './color-mapping';
import { createViewMatrix, createProjectionMatrix } from './camera-controller';
import { projectContoursToPlane } from './contour-projection';
import { cutSection } from './section-cutter';
import {
  vertexShaderSource,
  fragmentShaderSource,
  contourVertexShaderSource,
  contourFragmentShaderSource,
} from './shaders';

export class WebGLRenderer {
  private gl: WebGL2RenderingContext;
  private program: WebGLProgram | null = null;
  private contourProgram: WebGLProgram | null = null;
  private width: number;
  private height: number;
  private cameraAzimuth: number = 45;
  private cameraElevation: number = 30;
  private cameraDistance: number = 10;
  private targetX: number = 0;
  private targetY: number = 0;
  private targetZ: number = 0;
  private vertexBuffer: WebGLBuffer | null = null;
  private normalBuffer: WebGLBuffer | null = null;
  private indexBuffer: WebGLBuffer | null = null;
  private colorBuffer: WebGLBuffer | null = null;
  private indexCount: number = 0;
  private contourVertexBuffer: WebGLBuffer | null = null;
  private contourIndexCount: number = 0;
  private currentMesh: SurfaceMesh | null = null;
  private zMin: number = 0;

  private vao: WebGLVertexArrayObject | null = null;
  private contourVao: WebGLVertexArrayObject | null = null;

  private sectionVertexBuffer: WebGLBuffer | null = null;
  private sectionVao: WebGLVertexArrayObject | null = null;
  private sectionVertexCount: number = 0;

  constructor(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', {
      antialias: true,
      depth: true,
      stencil: false,
      alpha: false,
      premultipliedAlpha: false,
    });
    if (!gl) {
      throw new Error('WebGL 2 not available');
    }
    this.gl = gl;
    this.width = canvas.width;
    this.height = canvas.height;
  }

  init(): void {
    const gl = this.gl;

    this.program = createShaderProgram(gl, vertexShaderSource, fragmentShaderSource);
    this.contourProgram = createShaderProgram(gl, contourVertexShaderSource, contourFragmentShaderSource);

    this.vao = gl.createVertexArray();
    this.contourVao = gl.createVertexArray();
    this.sectionVao = gl.createVertexArray();

    this.vertexBuffer = gl.createBuffer();
    this.normalBuffer = gl.createBuffer();
    this.colorBuffer = gl.createBuffer();
    this.indexBuffer = gl.createBuffer();
    this.contourVertexBuffer = gl.createBuffer();
    this.sectionVertexBuffer = gl.createBuffer();

    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);
    gl.frontFace(gl.CCW);
    gl.clearColor(0.1, 0.1, 0.12, 1.0);
  }

  resize(): void {
    const canvas = this.gl.canvas as HTMLCanvasElement;
    const dpr = window.devicePixelRatio || 1;
    const displayWidth = Math.floor(canvas.clientWidth * dpr);
    const displayHeight = Math.floor(canvas.clientHeight * dpr);
    if (canvas.width !== displayWidth || canvas.height !== displayHeight) {
      canvas.width = displayWidth;
      canvas.height = displayHeight;
    }
    this.width = canvas.width;
    this.height = canvas.height;
    this.gl.viewport(0, 0, this.width, this.height);
  }

  clear(): void {
    this.gl.clear(this.gl.COLOR_BUFFER_BIT | this.gl.DEPTH_BUFFER_BIT);
  }

  setCamera(azimuth: number, elevation: number, distance: number): void {
    this.cameraAzimuth = azimuth;
    this.cameraElevation = Math.max(-89, Math.min(89, elevation));
    this.cameraDistance = Math.max(0.1, distance);
  }

  pan(dx: number, dy: number): void {
    const az = this.cameraAzimuth * Math.PI / 180;
    const rightX = Math.cos(az);
    const rightZ = -Math.sin(az);

    this.targetX += rightX * dx - 0;
    this.targetZ += rightZ * dx;
    this.targetY += dy;
  }

  rotate(dAzimuth: number, dElevation: number): void {
    this.cameraAzimuth += dAzimuth;
    this.cameraElevation = Math.max(-89, Math.min(89, this.cameraElevation + dElevation));
  }

  zoom(factor: number): void {
    this.cameraDistance = Math.max(0.1, this.cameraDistance * factor);
  }

  uploadSurface(grid: SampleGrid, options: RenderOptions): void {
    const mesh = gridToMesh(grid);
    this.uploadMesh(mesh, options.colorMap);
    this.currentMesh = mesh;
    this.zMin = mesh.zMin;
  }

  uploadParametricSurface(sample: ParametricSurfaceSample, options: RenderOptions): void {
    const mesh = parametricToMesh(sample);
    this.uploadMesh(mesh, options.colorMap);
    this.currentMesh = mesh;
    this.zMin = mesh.zMin;
  }

  private uploadMesh(mesh: SurfaceMesh, colorMap: ColorMap): void {
    const gl = this.gl;

    const vertexCount = mesh.vertices.length / 3;
    const zValues = new Float32Array(vertexCount);
    for (let i = 0; i < vertexCount; i++) {
      zValues[i] = mesh.vertices[i * 3 + 2];
    }
    const colors = applyColorMap(zValues, mesh.zMin, mesh.zMax, colorMap);

    gl.bindVertexArray(this.vao);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.vertexBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.vertices, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.normalBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.normals, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.colorBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, colors, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.indexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);

    gl.bindVertexArray(null);

    this.indexCount = mesh.indices.length;
  }

  uploadContourProjection(contours: ContourLine[]): void {
    const gl = this.gl;
    const projected = projectContoursToPlane(contours, this.zMin);

    gl.bindVertexArray(this.contourVao);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.contourVertexBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, projected, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

    gl.bindVertexArray(null);

    this.contourIndexCount = projected.length / 3;
  }

  render(): void {
    const gl = this.gl;
    this.resize();
    this.clear();

    if (this.indexCount === 0 || !this.program) return;

    const aspect = this.width / this.height;
    const projection = createProjectionMatrix(45, aspect, 0.1, 1000);
    const view = createViewMatrix(
      this.cameraAzimuth,
      this.cameraElevation,
      this.cameraDistance,
      [this.targetX, this.targetY, this.targetZ]
    );

    gl.useProgram(this.program);

    gl.uniformMatrix4fv(gl.getUniformLocation(this.program, 'uProjection'), false, projection);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.program, 'uModelView'), false, view);

    const normalMatrix = extractNormalMatrix(view);
    gl.uniformMatrix3fv(gl.getUniformLocation(this.program, 'uNormalMatrix'), false, normalMatrix);

    gl.uniform3f(gl.getUniformLocation(this.program, 'uLightDir'), 0.5, 0.8, 0.6);

    const az = this.cameraAzimuth * Math.PI / 180;
    const el = this.cameraElevation * Math.PI / 180;
    const eyeX = this.targetX + this.cameraDistance * Math.sin(az) * Math.cos(el);
    const eyeY = this.targetY + this.cameraDistance * Math.sin(el);
    const eyeZ = this.targetZ + this.cameraDistance * Math.cos(az) * Math.cos(el);
    gl.uniform3f(gl.getUniformLocation(this.program, 'uViewPos'), eyeX, eyeY, eyeZ);

    gl.uniform1f(gl.getUniformLocation(this.program, 'uAmbient'), 0.2);
    gl.uniform1f(gl.getUniformLocation(this.program, 'uDiffuse'), 0.6);
    gl.uniform1f(gl.getUniformLocation(this.program, 'uSpecular'), 0.3);
    gl.uniform1f(gl.getUniformLocation(this.program, 'uShininess'), 32.0);
    gl.uniform1i(gl.getUniformLocation(this.program, 'uWireframe'), 0);

    gl.bindVertexArray(this.vao);
    gl.drawElements(gl.TRIANGLES, this.indexCount, gl.UNSIGNED_INT, 0);
    gl.bindVertexArray(null);
  }

  renderWireframe(): void {
    const gl = this.gl;

    if (this.indexCount === 0 || !this.program) return;

    const aspect = this.width / this.height;
    const projection = createProjectionMatrix(45, aspect, 0.1, 1000);
    const view = createViewMatrix(
      this.cameraAzimuth,
      this.cameraElevation,
      this.cameraDistance,
      [this.targetX, this.targetY, this.targetZ]
    );

    gl.useProgram(this.program);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.program, 'uProjection'), false, projection);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.program, 'uModelView'), false, view);

    const normalMatrix = extractNormalMatrix(view);
    gl.uniformMatrix3fv(gl.getUniformLocation(this.program, 'uNormalMatrix'), false, normalMatrix);

    gl.uniform1i(gl.getUniformLocation(this.program, 'uWireframe'), 1);

    gl.bindVertexArray(this.vao);
    gl.drawElements(gl.TRIANGLES, this.indexCount, gl.UNSIGNED_INT, 0);
    gl.uniform1i(gl.getUniformLocation(this.program, 'uWireframe'), 0);
    gl.bindVertexArray(null);
  }

  renderContourProjection(): void {
    const gl = this.gl;

    if (this.contourIndexCount === 0 || !this.contourProgram) return;

    const aspect = this.width / this.height;
    const projection = createProjectionMatrix(45, aspect, 0.1, 1000);
    const view = createViewMatrix(
      this.cameraAzimuth,
      this.cameraElevation,
      this.cameraDistance,
      [this.targetX, this.targetY, this.targetZ]
    );

    gl.useProgram(this.contourProgram);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.contourProgram, 'uProjection'), false, projection);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.contourProgram, 'uModelView'), false, view);
    gl.uniform4f(gl.getUniformLocation(this.contourProgram, 'uLineColor'), 0.9, 0.9, 0.2, 1.0);

    gl.disable(gl.CULL_FACE);
    gl.bindVertexArray(this.contourVao);
    gl.drawArrays(gl.LINES, 0, this.contourIndexCount);
    gl.bindVertexArray(null);
    gl.enable(gl.CULL_FACE);
  }

  renderSectionPlane(z: number): void {
    const gl = this.gl;

    if (!this.currentMesh || !this.contourProgram) return;

    const segments = cutSection(this.currentMesh, z);
    if (segments.length === 0) return;

    gl.bindVertexArray(this.sectionVao);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.sectionVertexBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, segments, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

    gl.bindVertexArray(null);

    this.sectionVertexCount = segments.length / 3;

    const aspect = this.width / this.height;
    const projection = createProjectionMatrix(45, aspect, 0.1, 1000);
    const view = createViewMatrix(
      this.cameraAzimuth,
      this.cameraElevation,
      this.cameraDistance,
      [this.targetX, this.targetY, this.targetZ]
    );

    gl.useProgram(this.contourProgram);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.contourProgram, 'uProjection'), false, projection);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.contourProgram, 'uModelView'), false, view);
    gl.uniform4f(gl.getUniformLocation(this.contourProgram, 'uLineColor'), 1.0, 0.3, 0.3, 1.0);

    gl.disable(gl.CULL_FACE);
    gl.bindVertexArray(this.sectionVao);
    gl.drawArrays(gl.LINES, 0, this.sectionVertexCount);
    gl.bindVertexArray(null);
    gl.enable(gl.CULL_FACE);
  }

  toDataURL(): string {
    this.render();
    const canvas = this.gl.canvas as HTMLCanvasElement;
    return canvas.toDataURL('image/png');
  }

  destroy(): void {
    const gl = this.gl;

    gl.deleteBuffer(this.vertexBuffer);
    gl.deleteBuffer(this.normalBuffer);
    gl.deleteBuffer(this.indexBuffer);
    gl.deleteBuffer(this.colorBuffer);
    gl.deleteBuffer(this.contourVertexBuffer);
    gl.deleteBuffer(this.sectionVertexBuffer);
    gl.deleteVertexArray(this.vao);
    gl.deleteVertexArray(this.contourVao);
    gl.deleteVertexArray(this.sectionVao);
    gl.deleteProgram(this.program);
    gl.deleteProgram(this.contourProgram);

    this.vertexBuffer = null;
    this.normalBuffer = null;
    this.indexBuffer = null;
    this.colorBuffer = null;
    this.contourVertexBuffer = null;
    this.sectionVertexBuffer = null;
    this.vao = null;
    this.contourVao = null;
    this.sectionVao = null;
    this.program = null;
    this.contourProgram = null;
    this.indexCount = 0;
    this.contourIndexCount = 0;
    this.sectionVertexCount = 0;
    this.currentMesh = null;
  }
}

function extractNormalMatrix(view: Float32Array): Float32Array {
  const m00 = view[0], m01 = view[4], m02 = view[8];
  const m10 = view[1], m11 = view[5], m12 = view[9];
  const m20 = view[2], m21 = view[6], m22 = view[10];

  const det =
    m00 * (m11 * m22 - m12 * m21) -
    m01 * (m10 * m22 - m12 * m20) +
    m02 * (m10 * m21 - m11 * m20);

  const invDet = 1.0 / det;

  const n00 = (m11 * m22 - m12 * m21) * invDet;
  const n01 = (m02 * m21 - m01 * m22) * invDet;
  const n02 = (m01 * m12 - m02 * m11) * invDet;
  const n10 = (m12 * m20 - m10 * m22) * invDet;
  const n11 = (m00 * m22 - m02 * m20) * invDet;
  const n12 = (m02 * m10 - m00 * m12) * invDet;
  const n20 = (m10 * m21 - m11 * m20) * invDet;
  const n21 = (m01 * m20 - m00 * m21) * invDet;
  const n22 = (m00 * m11 - m01 * m10) * invDet;

  return new Float32Array([
    n00, n10, n20,
    n01, n11, n21,
    n02, n12, n22,
  ]);
}
